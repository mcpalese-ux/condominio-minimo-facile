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
 private static final String KEY_ALIAS="cmf-test-license-hmac-v2";
 private byte[] mac(String value) throws Exception {
  java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  if(!ks.containsAlias(KEY_ALIAS)){
   javax.crypto.KeyGenerator gen=javax.crypto.KeyGenerator.getInstance("HmacSHA256","AndroidKeyStore");
   gen.init(new android.security.keystore.KeyGenParameterSpec.Builder(KEY_ALIAS,android.security.keystore.KeyProperties.PURPOSE_SIGN|android.security.keystore.KeyProperties.PURPOSE_VERIFY).build());gen.generateKey();
  }
  javax.crypto.Mac mac=javax.crypto.Mac.getInstance("HmacSHA256");mac.init(ks.getKey(KEY_ALIAS,null));return mac.doFinal((PRODUCT+":test:v2:"+value).getBytes(java.nio.charset.StandardCharsets.UTF_8));
 }
 private synchronized String simulationStatus(){
  try{
   String status=prefs().getString("signed_status",null),tag=prefs().getString("signed_tag",null);
   if(status==null||tag==null)return "none";
   return java.security.MessageDigest.isEqual(mac(status),android.util.Base64.decode(tag,android.util.Base64.NO_WRAP))?status:"none";
  }catch(Exception e){return "none";}
 }
 private JSObject state(boolean ignored){String status=debug()?simulationStatus():"none";JSObject r=new JSObject();r.put("product",PRODUCT);r.put("pro",debug()&&"purchased".equals(status));r.put("status",status);r.put("test",debug());r.put("mode",debug()?"simulation":"unavailable");return r;}
 private synchronized void transition(PluginCall c,String next){
  if(!debug()){c.reject("Test disabilitato.");return;}
  String old=simulationStatus();
  boolean allowed="none".equals(next)||("purchased".equals(next)&&!"purchased".equals(old))||("pending".equals(next)&&!"purchased".equals(old)&&!"pending".equals(old))||("cancelled".equals(next)&&"pending".equals(old))||(("refunded".equals(next)||"revoked".equals(next))&&"purchased".equals(old));
  if(!allowed){c.reject("Transizione simulata non valida.");return;}
  try{
   String tag=android.util.Base64.encodeToString(mac(next),android.util.Base64.NO_WRAP);
   if(!prefs().edit().putString("signed_status",next).putString("signed_tag",tag).remove("status").remove("pro").commit()){c.reject("Licenza non salvata.");return;}
  }catch(Exception e){c.reject("Archivio licenza sicuro non disponibile.");return;}
  c.resolve(state(false));
 }
 @PluginMethod public void status(PluginCall c){c.resolve(state(false));}
 @PluginMethod public void purchaseTest(PluginCall c){if(debug()&&"purchased".equals(simulationStatus())){status(c);return;}transition(c,"purchased");}
 @PluginMethod public void restoreTest(PluginCall c){status(c);}
 @PluginMethod public void resetTest(PluginCall c){transition(c,"none");}
 @PluginMethod public void simulatePlayEvent(PluginCall c){String event=c.getString("event");if(event==null||!java.util.Arrays.asList("pending","cancelled","purchased","refunded","revoked").contains(event)){c.reject("Evento non valido.");return;}transition(c,event);}
 @PluginMethod public synchronized void testLicenseIntegrity(PluginCall c){
  if(!debug()||!"purchased".equals(simulationStatus())){c.reject("Test requires active simulated license.");return;}
  String tag=prefs().getString("signed_tag",null);
  if(tag==null){c.reject("Missing tag.");return;}
  boolean rejected=false,restored=false;
  try{
   if(!prefs().edit().putString("signed_tag","AAAA").commit())throw new IllegalStateException("write failed");
   rejected=!"purchased".equals(simulationStatus());
  }catch(Exception e){c.reject("Integrity test failed.");return;}
  finally{restored=prefs().edit().putString("signed_tag",tag).commit();}
  JSObject r=new JSObject();r.put("rejected",rejected);r.put("restored",restored&&"purchased".equals(simulationStatus()));c.resolve(r);
 }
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
