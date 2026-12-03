package it.condominiominimofacile.app;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;
import android.os.Handler;
import android.os.Looper;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name="CMFCommercialEntitlements")
public class CMFCommercialEntitlements extends Plugin {
 private static final String PRODUCT="cmf_pro_lifetime";
 private JSObject snapshot(String status){
  JSObject o=new JSObject();o.put("product",PRODUCT);o.put("platform","android");o.put("environment","production");boolean active=("verification-required".equals(status)||"unavailable".equals(status))&&new CMFOfflineEntitlement(getContext()).active();o.put("verified",active);o.put("pro",active);o.put("status",active?"purchased":status);return o;
 }
 @PluginMethod public void status(PluginCall c){query(c);}
 @PluginMethod public void restore(PluginCall c){query(c);}
 private void query(PluginCall c){
  Handler handler=new Handler(Looper.getMainLooper());
  handler.post(()->{
   AtomicBoolean done=new AtomicBoolean(false);
   BillingClient client=BillingClient.newBuilder(getContext()).setListener((r,p)->{}).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
   java.util.function.Consumer<String> finish=(status)->{
    if(done.compareAndSet(false,true)){client.endConnection();c.resolve(snapshot(status));}
   };
   handler.postDelayed(()->finish.accept("unavailable"),15000);
   try {
    client.startConnection(new BillingClientStateListener(){
     @Override public void onBillingServiceDisconnected(){finish.accept("unavailable");}
     @Override public void onBillingSetupFinished(BillingResult result){
      if(done.get())return;
      if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){finish.accept("unavailable");return;}
      client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),(billing,purchases)->{
       if(billing.getResponseCode()!=BillingClient.BillingResponseCode.OK){finish.accept("unavailable");return;}
       boolean pending=false;
       for(Purchase p:purchases)if(p.getProducts().contains(PRODUCT)){
        if(p.getPurchaseState()==Purchase.PurchaseState.PURCHASED){finish.accept("verification-required");return;}
        if(p.getPurchaseState()==Purchase.PurchaseState.PENDING)pending=true;
       }
       finish.accept(pending?"pending":"none");
      });
     }
    });
   } catch(Exception e){finish.accept("unavailable");}
  });
 }
}
