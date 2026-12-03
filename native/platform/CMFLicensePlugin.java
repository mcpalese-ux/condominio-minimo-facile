package it.condominiominimofacile.app;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;
import java.util.Collections;

@CapacitorPlugin(name="CMFLicense")
public class CMFLicensePlugin extends Plugin {
 private static final String PRODUCT="cmf_pro_lifetime";
 private SharedPreferences prefs(){return getContext().getSharedPreferences("cmf-test-license-v1",Context.MODE_PRIVATE);}
 private boolean debug(){return (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE)!=0;}
 private String simulationStatus(){return prefs().getString("status",prefs().getBoolean("pro",false)?"purchased":"none");}
 private JSObject state(boolean ignored){String status=debug()?simulationStatus():"none";JSObject r=new JSObject();r.put("product",PRODUCT);r.put("pro",debug()&&"purchased".equals(status));r.put("status",status);r.put("test",debug());r.put("mode",debug()?"simulation":"unavailable");return r;}
 private synchronized void transition(PluginCall c,String next){
  if(!debug()){c.reject("Test disabilitato.");return;}
  String old=simulationStatus();
  boolean allowed="none".equals(next)||("purchased".equals(next)&&!"purchased".equals(old))||("pending".equals(next)&&!"purchased".equals(old)&&!"pending".equals(old))||("cancelled".equals(next)&&"pending".equals(old))||(("refunded".equals(next)||"revoked".equals(next))&&"purchased".equals(old));
  if(!allowed){c.reject("Transizione simulata non valida.");return;}
  if(!prefs().edit().putString("status",next).remove("pro").commit()){c.reject("Licenza non salvata.");return;}
  c.resolve(state(false));
 }
 @PluginMethod public void status(PluginCall c){c.resolve(state(false));}
 @PluginMethod public void purchaseTest(PluginCall c){if(debug()&&"purchased".equals(simulationStatus())){status(c);return;}transition(c,"purchased");}
 @PluginMethod public void restoreTest(PluginCall c){status(c);}
 @PluginMethod public void resetTest(PluginCall c){transition(c,"none");}
 @PluginMethod public void simulatePlayEvent(PluginCall c){String event=c.getString("event");if(event==null||!java.util.Arrays.asList("pending","cancelled","purchased","refunded","revoked").contains(event)){c.reject("Evento non valido.");return;}transition(c,event);}
 @PluginMethod public void storeTestInfo(PluginCall c){
  if(!debug()){c.reject("Test disabilitato.");return;}
  BillingClient client=BillingClient.newBuilder(getContext()).setListener((r,p)->{}).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
  client.startConnection(new BillingClientStateListener(){
   @Override public void onBillingServiceDisconnected(){client.endConnection();c.reject("Connessione Play interrotta.");}
   @Override public void onBillingSetupFinished(BillingResult result){
    if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){client.endConnection();JSObject o=new JSObject();o.put("message","Google Play Billing non disponibile: configurare una traccia di test e tester autorizzati.");c.resolve(o);return;}
    QueryProductDetailsParams.Product product=QueryProductDetailsParams.Product.newBuilder().setProductId(PRODUCT).setProductType(BillingClient.ProductType.INAPP).build();
    client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(product)).build(),(billing,details)->{
      JSObject o=new JSObject();o.put("message",billing.getResponseCode()==BillingClient.BillingResponseCode.OK&&!details.getProductDetailsList().isEmpty()?"Prodotto Play trovato. Acquisti reali disabilitati.":"Prodotto Play non configurato.");client.endConnection();c.resolve(o);
    });
   }
  });
 }
 @PluginMethod public void storeTestRestore(PluginCall c){
  if(!debug()){c.reject("Test disabilitato.");return;}
  BillingClient client=BillingClient.newBuilder(getContext()).setListener((r,p)->{}).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
  client.startConnection(new BillingClientStateListener(){
   @Override public void onBillingServiceDisconnected(){client.endConnection();c.reject("Connessione Play interrotta.");}
   @Override public void onBillingSetupFinished(BillingResult result){
    if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){client.endConnection();c.reject("Google Play non disponibile.");return;}
    client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),(billing,purchases)->{
      try{
       if(billing.getResponseCode()!=BillingClient.BillingResponseCode.OK){c.reject("Verifica Play non riuscita.");return;}
       boolean purchased=false,pending=false;
       for(Purchase p:purchases)if(p.getProducts().contains(PRODUCT)){if(p.getPurchaseState()==Purchase.PurchaseState.PURCHASED)purchased=true;if(p.getPurchaseState()==Purchase.PurchaseState.PENDING)pending=true;}
       // Read-only diagnosis. Never trust a client receipt or acknowledge a purchase in this candidate.
       c.reject(purchased?"Acquisto rilevato: serve verifica della transazione prima dello sblocco.":pending?"Acquisto in attesa, nessuno sblocco.":"Nessun acquisto Play rilevato.");
      }finally{client.endConnection();}
    });
   }
  });
 }
 @PluginMethod public void storeTestPurchase(PluginCall c){c.reject("Acquisti Google Play disabilitati in questa build.");}
}
