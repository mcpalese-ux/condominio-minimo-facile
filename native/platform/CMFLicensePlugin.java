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
 private JSObject state(boolean pro){JSObject r=new JSObject();r.put("product",PRODUCT);r.put("pro",pro);r.put("test",true);r.put("mode","simulation");return r;}
 @PluginMethod public void status(PluginCall c){c.resolve(state(debug()&&prefs().getBoolean("pro",false)));}
 @PluginMethod public void purchaseTest(PluginCall c){if(!debug()){c.reject("Test disabilitato.");return;}if(!prefs().edit().putBoolean("pro",true).commit()){c.reject("Licenza non salvata.");return;}c.resolve(state(true));}
 @PluginMethod public void restoreTest(PluginCall c){status(c);}
 @PluginMethod public void resetTest(PluginCall c){if(!prefs().edit().remove("pro").commit()){c.reject("Licenza non aggiornata.");return;}c.resolve(state(false));}
 @PluginMethod public void storeTestInfo(PluginCall c){
  if(!debug()){c.reject("Test disabilitato.");return;}
  BillingClient client=BillingClient.newBuilder(getContext()).setListener((r,p)->{}).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
  client.startConnection(new BillingClientStateListener(){
   @Override public void onBillingServiceDisconnected(){}
   @Override public void onBillingSetupFinished(BillingResult result){
    if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){client.endConnection();JSObject o=new JSObject();o.put("message","Google Play Billing non disponibile: configurare una traccia di test e tester autorizzati.");c.resolve(o);return;}
    QueryProductDetailsParams.Product product=QueryProductDetailsParams.Product.newBuilder().setProductId(PRODUCT).setProductType(BillingClient.ProductType.INAPP).build();
    client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(product)).build(),(billing,details)->{
      JSObject o=new JSObject();o.put("message",billing.getResponseCode()==BillingClient.BillingResponseCode.OK&&!details.getProductDetailsList().isEmpty()?"Prodotto Play trovato. Acquisti reali disabilitati.":"Prodotto Play non configurato.");client.endConnection();c.resolve(o);
    });
   }
  });
 }
 @PluginMethod public void storeTestRestore(PluginCall c){c.reject("Ripristino Play non attivo: richiede prodotto, account di test e verifica della transazione. Usa Ripristina acquisto di test.");}
 @PluginMethod public void storeTestPurchase(PluginCall c){c.reject("Acquisti Google Play disabilitati in questa build.");}
}
