package it.condominiominimofacile.app;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;
import android.os.Handler;
import android.os.Looper;
import android.os.CancellationSignal;
import java.security.GeneralSecurityException;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name="CMFCommercialEntitlements")
public class CMFCommercialEntitlements extends Plugin {
 private static final String PRODUCT="cmf_pro_lifetime";
 // Source-level release gate; cannot be enabled by JS, a receipt or a backup.
 private static final boolean REAL_PURCHASES_ENABLED=false;
 private final AtomicBoolean busy=new AtomicBoolean(false);
 private CMFLicenseSession identity;
 private CMFOfflineEntitlement cache;
 private CancellationSignal loginCancellation;
 private final Handler identityHandler=new Handler(Looper.getMainLooper());
 @Override public void load(){
  super.load();
  if(CMFGoogleCredentialProvider.configured()){
   identity=CMFGoogleCredentialProvider.createSession();
   cache=new CMFOfflineEntitlement(getContext());
  }
 }
 private static final class Session {
  final String owner;
  final CMFLicenseSession.Session authenticated;
  final CMFPlayProtocolClient validator;
  Session(CMFLicenseSession.Session authenticated,CMFPlayProtocolClient validator){this.authenticated=authenticated;this.owner=authenticated.owner;this.validator=validator;}
 }
 private Session authenticatedSession(){
  if(!CMFGoogleCredentialProvider.configured()||identity==null||cache==null)return null;
  CMFLicenseSession.Session current=identity.current();
  CMFOfflineEntitlement.IdentityBinding binding=cache.boundIdentity();
  return current==null||binding==null||!current.owner.equals(binding.owner)?null:new Session(current,new CMFPlayProtocolClient(cache,identity.transport(current),binding));
 }
 private boolean current(Session session){return session!=null&&identity!=null&&identity.isCurrent(session.authenticated);}
 private JSObject identityState(String status){
  JSObject o=new JSObject();o.put("status",status);o.put("authenticated","authenticated".equals(status));return o;
 }
 @PluginMethod public void identityStatus(PluginCall c){
  c.resolve(identityState(!CMFGoogleCredentialProvider.configured()?"disabled":authenticatedSession()!=null?"authenticated":cache!=null&&cache.boundActive(cache.boundIdentity())?"offline":"required"));
 }
 @PluginMethod public void signIn(PluginCall call){
  if(!CMFGoogleCredentialProvider.configured()||identity==null){call.resolve(identityState("disabled"));return;}
  identityHandler.post(()->{
   if(authenticatedSession()!=null){call.resolve(identityState("authenticated"));return;}
   if(identity.current()!=null)identity.invalidate();
   if(!busy.compareAndSet(false,true)){call.reject("Operazione già in corso.");return;}
   final long ticket=identity.start();
   final CancellationSignal cancellation=new CancellationSignal();
   loginCancellation=cancellation;
   AtomicBoolean done=new AtomicBoolean(false);
   final Runnable[] timeout=new Runnable[1];
   java.util.function.Consumer<String> finish=status->{
    if(!done.compareAndSet(false,true))return;
    if(timeout[0]!=null)identityHandler.removeCallbacks(timeout[0]);
    if(!"authenticated".equals(status))identity.cancel(ticket);
    cancellation.cancel();loginCancellation=null;busy.set(false);
    call.resolve(identityState(status));notifyListeners("licenseChanged",new JSObject());
   };
   timeout[0]=()->finish.accept("unavailable");
   identityHandler.postDelayed(timeout[0],125000L);
   new Thread(()->{
    try{
     CMFLicenseSession.Challenge challenge=identity.challenge(ticket);
     identityHandler.post(()->{
      if(done.get()||cancellation.isCanceled())return;
      try{
       CMFGoogleCredentialProvider.request(getActivity(),challenge.nonce,cancellation,identityHandler::post,token->{
        if(done.get()||cancellation.isCanceled())return;
        new Thread(()->{
         try{
          CMFLicenseSession.Session verified=identity.complete(challenge,token);
          identityHandler.post(()->{
           if(done.get()||!identity.isCurrent(verified)){finish.accept("required");return;}
           try{cache.bindIdentity(verified.owner);finish.accept("authenticated");}
           catch(Exception e){
            identity.invalidate();
            new Thread(()->{try{identity.revoke(verified);}catch(Exception ignored){}},"cmf-identity-revoke").start();
            finish.accept("required");
           }
          });
         }catch(Exception e){identityHandler.post(()->finish.accept("required"));}
        },"cmf-identity-exchange").start();
       },()->finish.accept("required"));
      }catch(Exception e){finish.accept("required");}
     });
    }catch(Exception e){identityHandler.post(()->finish.accept("unavailable"));}
   },"cmf-identity-nonce").start();
  });
 }
 @PluginMethod public void signOut(PluginCall call){
  identityHandler.post(()->{
   if(identity==null||!CMFGoogleCredentialProvider.configured()){call.resolve(identityState("disabled"));return;}
   CMFLicenseSession.Session old=identity.invalidate();
   if(loginCancellation!=null)loginCancellation.cancel();
   boolean cleared=true;
   try{if(cache!=null)cache.forgetIdentity();}catch(Exception failure){cleared=false;}
   // Local logout is immediate; remote revocation is best effort, bounded by session TTL.
   if(old!=null)new Thread(()->{try{identity.revoke(old);}catch(Exception ignored){}},"cmf-identity-logout").start();
   try{CMFGoogleCredentialProvider.clear(getContext(),identityHandler::post);}catch(Exception ignored){}
   call.resolve(identityState(cleared?"required":"unavailable"));notifyListeners("licenseChanged",new JSObject());
  });
 }
 @Override protected void handleOnDestroy(){
  if(identity!=null)identity.invalidate();
  if(loginCancellation!=null)loginCancellation.cancel();
  super.handleOnDestroy();
 }
 private static String observation(int code){
  return code==BillingClient.BillingResponseCode.SERVICE_DISCONNECTED||code==BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE||code==BillingClient.BillingResponseCode.NETWORK_ERROR?"unavailable":"verification-required";
 }
 private JSObject snapshot(String status){
  JSObject o=new JSObject();o.put("product",PRODUCT);o.put("platform","android");o.put("environment","production");
  boolean pro="purchased".equals(status);
  o.put("verified",pro);o.put("pro",pro);o.put("status",status);return o;
 }
 @Override protected void handleOnResume(){super.handleOnResume();notifyListeners("licenseChanged",new JSObject());}
 @PluginMethod public void status(PluginCall c){query(c,false);}
 @PluginMethod public void restore(PluginCall c){query(c,false);}
 @PluginMethod public void purchase(PluginCall c){
  if(!REAL_PURCHASES_ENABLED){c.reject("Acquisti commerciali disabilitati.");return;}
  query(c,true);
 }
 private void query(PluginCall call,boolean buy){
  final Session session=authenticatedSession();
  final CMFOfflineEntitlement.IdentityBinding binding=cache==null?null:cache.boundIdentity();
  if(buy&&(session==null||session.validator==null||!session.owner.matches("[a-f0-9]{64}"))){call.reject("Sessione licenza non configurata.");return;}
  if(!busy.compareAndSet(false,true)){call.reject("Operazione già in corso.");return;}
  Handler handler=new Handler(Looper.getMainLooper());
  handler.post(()->{
   AtomicBoolean done=new AtomicBoolean(false),verifying=new AtomicBoolean(false);
   final BillingClient[] ref=new BillingClient[1];
   final Runnable[] timeout=new Runnable[1];
   java.util.function.Consumer<String> finish=(status)->{
    if(done.compareAndSet(false,true)){
     if(timeout[0]!=null)handler.removeCallbacks(timeout[0]);
     if(ref[0]!=null)ref[0].endConnection();
     boolean authorized=cache!=null&&cache.boundActive(binding)&&(session==null||current(session));
     busy.set(false);call.resolve(snapshot("purchased".equals(status)&&!authorized?"verification-required":status));
    }
   };
   java.util.function.BiConsumer<String,String> reconcile=(observation,receipt)->{
    if(done.get())return;
    if(session==null||session.validator==null||!current(session)){
     try{finish.accept(cache!=null?cache.observeBound(binding,observation,receipt):"purchased".equals(observation)?"verification-required":observation);}
     catch(Exception failure){finish.accept("verification-required");}return;
    }
    if(!verifying.compareAndSet(false,true))return;
    new Thread(()->{
     String result;
     try {result=session.validator.reconcile(session.owner,observation,receipt);}
     catch(Exception failure){result="verification-required";}
     final String status=result;
     handler.post(()->finish.accept(status));
    },"cmf-license-verification").start();
   };
   java.util.function.Consumer<List<Purchase>> check=(purchases)->{
    if(done.get())return;
    boolean pending=false;
    Purchase chosen=null;
    for(Purchase p:purchases)if(p.getProducts().contains(PRODUCT)){
     if(p.getPurchaseState()==Purchase.PurchaseState.PURCHASED){
      if(chosen!=null){reconcile.accept("verification-required",null);return;}
      chosen=p;
     }else if(p.getPurchaseState()==Purchase.PurchaseState.PENDING)pending=true;
    }
    if(chosen==null){reconcile.accept(pending?"pending":"none",null);return;}
    reconcile.accept("purchased",chosen.getPurchaseToken());
   };
   try {
    BillingClient client=BillingClient.newBuilder(getContext()).setListener((r,p)->{
     if(done.get()||!buy)return;
     int code=r.getResponseCode();
     if(code==BillingClient.BillingResponseCode.USER_CANCELED){finish.accept("cancelled");return;}
     if(code==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED){
      ref[0].queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
       (billing,purchases)->{if(billing.getResponseCode()==BillingClient.BillingResponseCode.OK)check.accept(purchases);else finish.accept("unavailable");});return;
     }
     if(code!=BillingClient.BillingResponseCode.OK||p==null){finish.accept("unavailable");return;}
     check.accept(p);
    }).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
    ref[0]=client;
    timeout[0]=()->finish.accept("unavailable");
    handler.postDelayed(timeout[0],buy?300000L:30000L);
    client.startConnection(new BillingClientStateListener(){
     @Override public void onBillingServiceDisconnected(){reconcile.accept("unavailable",null);}
     @Override public void onBillingSetupFinished(BillingResult result){
      if(done.get())return;
      if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){reconcile.accept(observation(result.getResponseCode()),null);return;}
      client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),(billing,purchases)->{
       if(done.get())return;
       if(billing.getResponseCode()!=BillingClient.BillingResponseCode.OK){reconcile.accept(observation(billing.getResponseCode()),null);return;}
       boolean owned=false;for(Purchase p:purchases)if(p.getProducts().contains(PRODUCT))owned=true;
       if(!buy||owned){check.accept(purchases);return;}
       if(!REAL_PURCHASES_ENABLED||session==null){finish.accept("unavailable");return;}
       QueryProductDetailsParams.Product product=QueryProductDetailsParams.Product.newBuilder().setProductId(PRODUCT).setProductType(BillingClient.ProductType.INAPP).build();
       client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(product)).build(),(detailsResult,details)->{
        if(done.get())return;
        if(detailsResult.getResponseCode()!=BillingClient.BillingResponseCode.OK){finish.accept("unavailable");return;}
        List<ProductDetails> products=details.getProductDetailsList();
        if(products.size()!=1||!PRODUCT.equals(products.get(0).getProductId())){finish.accept("unavailable");return;}
        ProductDetails item=products.get(0);
        List<ProductDetails.OneTimePurchaseOfferDetails> offers=item.getOneTimePurchaseOfferDetailsList();
        // No guessed offer or price. Multi-offer selection requires explicit store configuration.
        if(offers==null||offers.size()!=1||offers.get(0).getOfferToken().isEmpty()){finish.accept("unavailable");return;}
        BillingFlowParams.ProductDetailsParams selected=BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(item).setOfferToken(offers.get(0).getOfferToken()).build();
        handler.post(()->{
         if(done.get()||!REAL_PURCHASES_ENABLED||!current(session)||getActivity()==null||getActivity().isFinishing()){finish.accept("unavailable");return;}
         BillingResult launched=client.launchBillingFlow(getActivity(),BillingFlowParams.newBuilder()
           .setProductDetailsParamsList(Collections.singletonList(selected)).setObfuscatedAccountId(session.owner).build());
         if(launched.getResponseCode()!=BillingClient.BillingResponseCode.OK)finish.accept("unavailable");
        });
       });
      });
     }
    });
   } catch(Exception e){finish.accept("unavailable");}
  });
 }
}
