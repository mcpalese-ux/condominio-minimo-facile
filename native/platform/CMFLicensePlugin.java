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
 private JSObject state(boolean pro){JSObject r=new JSObject();r.put("product",PRODUCT);r.put("pro",pro);r.put("test",debug());r.put("mode",debug()?"simulation":"unavailable");return r;}
 @PluginMethod public void status(PluginCall c){c.resolve(state(debug()&&prefs().getBoolean("pro",false)));}
 @PluginMethod public void purchaseTest(PluginCall c){if(!debug()){c.reject("Test disabilitato.");return;}if(!prefs().edit().putBoolean("pro",true).commit()){c.reject("Licenza non salvata.");return;}c.resolve(state(true));}
 @PluginMethod public void restoreTest(PluginCall c){status(c);}
 @PluginMethod public void resetTest(PluginCall c){if(!debug()){c.reject("Test disabilitato.");return;}if(!prefs().edit().remove("pro").commit()){c.reject("Licenza non aggiornata.");return;}c.resolve(state(false));}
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
