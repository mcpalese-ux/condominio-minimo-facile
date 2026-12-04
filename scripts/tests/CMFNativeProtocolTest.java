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
public class CMFNativeProtocolTest {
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
 @Test public void actualNativeValidatorExchange() throws Exception{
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
  assertEquals("pending",client.refresh(owner,token));assertFalse(client.offlineActive(owner,token));
  control(tls,bearer,"/fixture/complete",new JSONObject().put("token",token));
  // An unauthenticated exchange must not populate the cache.
  try{new CMFPlayProtocolClient(cache,new CMFPlayHttpsTransport(ORIGIN,"wrong",connections)).refresh(owner,token);fail("unauthenticated");}catch(IOException expected){}
  assertFalse(client.offlineActive(owner,token));
  // A changed challenge owner must not be signed or redeemed.
  CMFPlayProtocolClient invalid=new CMFPlayProtocolClient(cache,(path,body)->{
   JSONObject r=transport.post(path,body);if("/challenge".equals(path))r.put("owner",new String(new char[64]).replace('\0', 'b'));return r;
  });
  try{invalid.refresh(owner,token);fail("invalid challenge accepted");}catch(GeneralSecurityException expected){}
  assertEquals("purchased",client.refresh(owner,token));
  assertEquals("purchased",client.refresh(owner,token));
  assertEquals(1,control(tls,bearer,"/fixture/count",new JSONObject()).getInt("acknowledgements"));
  CMFPlayProtocolClient reopened=new CMFPlayProtocolClient(new CMFOfflineEntitlement(app),transport);
  assertTrue(reopened.offlineActive(owner,token));assertFalse(reopened.offlineActive(new String(new char[64]).replace('\0', 'b'),token));assertFalse(reopened.offlineActive(owner,"wrong"));
  // Wrong outer status must not persist a valid signed purchase as a revocation.
  CMFPlayProtocolClient mismatched=new CMFPlayProtocolClient(cache,(path,body)->{
   JSONObject r=transport.post(path,body);if("/redeem".equals(path)){String lease=r.getString("lease");r.remove("lease");r.put("status","revoked");r.put("revocation",lease);}return r;
  });
  try{mismatched.refresh(owner,token);fail("mismatched signed status accepted");}catch(GeneralSecurityException expected){}
  assertTrue(reopened.offlineActive(owner,token));
  control(tls,bearer,"/fixture/revoke",new JSONObject().put("token",token));
  assertEquals("revoked",reopened.refresh(owner,token));assertFalse(reopened.offlineActive(owner,token));
  assertFalse(new CMFPlayProtocolClient(new CMFOfflineEntitlement(app),transport).offlineActive(owner,token));
  // No Play Store UI, real receipt, payment API, production account or endpoint used.
 }
}
