package it.condominiominimofacile.app;

import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.*;
import java.net.URI;
import java.security.*;
import java.security.cert.CertificateFactory;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.*;
import static org.junit.Assert.*;

/** Real native HTTPS -> Node SQLite validator -> signed Android Keystore cache.
 * Fixture credentials and TLS trust are generated only on a disposable runner.
 */
@RunWith(AndroidJUnit4.class)
public class CMFLicenseLifecycleTest {
 private static final URI ORIGIN=URI.create("https://127.0.0.1:18765/");
 private byte[] read(InputStream in) throws Exception{
  try(InputStream src=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[4096];int n;while((n=src.read(b))!=-1)out.write(b,0,n);return out.toByteArray();}
 }
 private JSONObject control(SSLSocketFactory tls,String bearer,String path,JSONObject data) throws Exception{
  HttpsURLConnection c=(HttpsURLConnection)ORIGIN.resolve(path).toURL().openConnection();
  c.setSSLSocketFactory(tls);c.setInstanceFollowRedirects(false);c.setConnectTimeout(5000);c.setReadTimeout(10000);
  c.setRequestMethod("POST");c.setRequestProperty("Authorization","Bearer "+bearer);c.setRequestProperty("Content-Type","application/json");c.setDoOutput(true);
  try{try(OutputStream out=c.getOutputStream()){out.write(data.toString().getBytes(StandardCharsets.UTF_8));}
   assertEquals(200,c.getResponseCode());return new JSONObject(new String(read(c.getInputStream()),StandardCharsets.UTF_8));
  }finally{c.disconnect();}
 }
 @Test public void reconcileRenewalAndDurableSuppression() throws Exception{
  Context app=InstrumentationRegistry.getInstrumentation().getTargetContext();
  Context tests=InstrumentationRegistry.getInstrumentation().getContext();
  JSONObject fixture=new JSONObject(new String(read(tests.getAssets().open("fixture.json")),StandardCharsets.UTF_8));
  String owner=fixture.getString("owner"),bearer=fixture.getString("bearer");
  KeyStore trust=KeyStore.getInstance(KeyStore.getDefaultType());trust.load(null);
  try(InputStream cert=tests.getAssets().open("tls.crt")){trust.setCertificateEntry("fixture",CertificateFactory.getInstance("X.509").generateCertificate(cert));}
  TrustManagerFactory tm=TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());tm.init(trust);
  SSLContext ssl=SSLContext.getInstance("TLS");ssl.init(null,tm.getTrustManagers(),null);
  SSLSocketFactory tls=ssl.getSocketFactory();
  CMFOfflineEntitlement cache=new CMFOfflineEntitlement(app);
  assertFalse(cache.active());CMFOfflineEntitlement.TRUSTED_RSA_SPKI=fixture.getString("issuer");
  CMFPlayHttpsTransport.ConnectionFactory connections=url->{HttpsURLConnection c=(HttpsURLConnection)url.openConnection();c.setSSLSocketFactory(tls);return c;};
  CMFPlayHttpsTransport transport=new CMFPlayHttpsTransport(ORIGIN,bearer,connections);
  CMFPlayProtocolClient client=new CMFPlayProtocolClient(cache,transport);
  String token=control(tls,bearer,"/fixture/begin",new JSONObject()).getString("token");
  control(tls,bearer,"/fixture/complete",new JSONObject().put("token",token));
  assertEquals("purchased",client.reconcile(owner,"purchased",token));
  assertEquals(token,cache.cachedReceipt(owner));
  String sealed=app.getSharedPreferences("cmf-commercial-entitlement-v1",Context.MODE_PRIVATE).getString("sealed","");
  assertFalse(sealed.contains(token));
  CMFOfflineEntitlement reopenedCache=new CMFOfflineEntitlement(app);
  CMFPlayProtocolClient reopened=new CMFPlayProtocolClient(reopenedCache,transport);
  // Store unavailable but validator reachable: renew the known, sealed receipt.
  assertEquals("purchased",reopened.reconcile(owner,"unavailable",null));
  assertTrue(reopened.offlineActive(owner,token));
  CMFPlayProtocolClient offline=new CMFPlayProtocolClient(reopenedCache,(path,body)->{throw new CMFPlayProtocolClient.Unavailable(new IOException("fixture network unavailable"));});
  assertEquals("purchased",offline.reconcile(owner,"unavailable",null));
  String other=new String(new char[64]).replace('\0','b');
  assertEquals("unavailable",offline.reconcile(other,"unavailable",null));
  assertEquals("pending",reopened.reconcile(owner,"pending",null));
  assertFalse(new CMFOfflineEntitlement(app).active());
  assertEquals("unavailable",offline.reconcile(owner,"unavailable",null));
  assertEquals("purchased",reopened.reconcile(owner,"purchased",token));
  // An authoritative missing purchase cannot be overridden by a valid lease.
  assertEquals("verification-required",reopened.reconcile(owner,"none",null));
  assertFalse(new CMFOfflineEntitlement(app).active());
  assertEquals("unavailable",offline.reconcile(owner,"unavailable",null));
  assertEquals("purchased",reopened.reconcile(owner,"purchased",token));
  // Auth failure is NOT a transient network failure, so persist suppression.
  CMFPlayProtocolClient denied=new CMFPlayProtocolClient(reopenedCache,new CMFPlayHttpsTransport(ORIGIN,"wrong",connections));
  try{denied.reconcile(owner,"purchased",token);fail("authentication error ignored");}catch(IOException expected){}
  assertFalse(new CMFOfflineEntitlement(app).active());
  assertEquals("unavailable",offline.reconcile(owner,"unavailable",null));
  assertEquals("purchased",reopened.reconcile(owner,"purchased",token));
  control(tls,bearer,"/fixture/revoke",new JSONObject().put("token",token));
  assertEquals("revoked",reopened.reconcile(owner,"none",null));
  assertFalse(new CMFOfflineEntitlement(app).active());
  assertEquals("unavailable",offline.reconcile(owner,"unavailable",null));
 }
}
