package it.condominiominimofacile.app;

import android.content.Context;
import android.util.Base64;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.*;
import java.net.URI;
import java.security.*;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.cert.CertificateFactory;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.*;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class CMFAccountRecoveryTest {
 private static final URI ORIGIN=URI.create("https://127.0.0.1:18765/");
 private byte[] read(InputStream in) throws Exception{
  try(InputStream src=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[4096];int n;while((n=src.read(b))!=-1)out.write(b,0,n);return out.toByteArray();}
 }
 private static String enc(byte[] b){return Base64.encodeToString(b,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
 private String jwt(JSONObject fixture,String subject,String nonce) throws Exception{
  long now=System.currentTimeMillis()/1000;
  JSONObject header=new JSONObject().put("alg","RS256").put("kid","cmf-test-identity");
  JSONObject payload=new JSONObject().put("iss","https://accounts.google.com").put("aud",fixture.getString("audience")).put("sub",subject).put("nonce",nonce).put("iat",now).put("exp",now+300);
  String body=enc(header.toString().getBytes(StandardCharsets.UTF_8))+"."+enc(payload.toString().getBytes(StandardCharsets.UTF_8));
  PrivateKey key=KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Base64.decode(fixture.getString("signer"),Base64.DEFAULT)));
  Signature sig=Signature.getInstance("SHA256withRSA");sig.initSign(key);sig.update(body.getBytes(StandardCharsets.UTF_8));return body+"."+enc(sig.sign());
 }
 private CMFLicenseSession.Session login(CMFLicenseSession identity,JSONObject fixture,JSONObject account) throws Exception{
  CMFLicenseSession.Challenge c=identity.challenge(identity.start());
  CMFLicenseSession.Session session=identity.complete(c,jwt(fixture,account.getString("subject"),c.nonce));
  assertEquals(account.getString("owner"),session.owner);return session;
 }
 private void logout(CMFLicenseSession identity,CMFOfflineEntitlement cache) throws Exception{
  CMFLicenseSession.Session old=identity.invalidate();cache.forgetIdentity();identity.revoke(old);
 }
 private static String hash(String token) throws Exception{
  byte[] bytes=MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
  StringBuilder s=new StringBuilder();for(byte b:bytes)s.append(String.format(java.util.Locale.ROOT,"%02x",b&255));return s.toString();
 }
 @Test public void accountScopedRecoveryPreservesSequencesAndRejectsLateResponses() throws Exception{
  Context app=InstrumentationRegistry.getInstrumentation().getTargetContext(),tests=InstrumentationRegistry.getInstrumentation().getContext();
  JSONObject fixture=new JSONObject(new String(read(tests.getAssets().open("recovery-fixture.json")),StandardCharsets.UTF_8));
  JSONObject a=fixture.getJSONArray("accounts").getJSONObject(0),b=fixture.getJSONArray("accounts").getJSONObject(1);
  String ownerA=a.getString("owner"),ownerB=b.getString("owner"),tokenA=a.getString("token"),tokenB=b.getString("token");
  assertNotEquals(ownerA,ownerB);assertFalse(CMFGoogleCredentialProvider.configured());
  KeyStore trust=KeyStore.getInstance(KeyStore.getDefaultType());trust.load(null);
  try(InputStream cert=tests.getAssets().open("tls.crt")){trust.setCertificateEntry("fixture",CertificateFactory.getInstance("X.509").generateCertificate(cert));}
  TrustManagerFactory tm=TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());tm.init(trust);
  SSLContext ssl=SSLContext.getInstance("TLS");ssl.init(null,tm.getTrustManagers(),null);
  CMFPlayHttpsTransport.ConnectionFactory connections=url->{HttpsURLConnection c=(HttpsURLConnection)url.openConnection();c.setSSLSocketFactory(ssl.getSocketFactory());return c;};
  CMFLicenseSession.Exchange exchange=(path,bearer,body)->path.startsWith("/identity/")?CMFPlayHttpsTransport.identity(ORIGIN,path,bearer,body,connections):new CMFPlayHttpsTransport(ORIGIN,bearer,connections).post(path,body);
  CMFLicenseSession identity=new CMFLicenseSession(exchange);
  CMFOfflineEntitlement cache=new CMFOfflineEntitlement(app);
  CMFOfflineEntitlement.TRUSTED_RSA_SPKI=fixture.getString("issuer");
  android.content.SharedPreferences prefs=app.getSharedPreferences("cmf-commercial-entitlement-v1",Context.MODE_PRIVATE);
  assertFalse(prefs.contains("sealed"));
  android.content.SharedPreferences unrelated=app.getSharedPreferences("cmf-recovery-independent-data",Context.MODE_PRIVATE);
  assertTrue(unrelated.edit().putString("archive","preserve-accounting-sentinel").commit());
  CMFLicenseSession.Session first=login(identity,fixture,a);
  CMFOfflineEntitlement.IdentityBinding bindA=cache.bindIdentity(ownerA);
  final String[] saved={null};
  CMFPlayProtocolClient.Transport transportA=identity.transport(first);
  CMFPlayProtocolClient clientA=new CMFPlayProtocolClient(cache,(path,body)->{
   JSONObject result=transportA.post(path,body);
   if(path.equals("/redeem")&&saved[0]==null)saved[0]=result.getString("lease");
   return result;
  },bindA);
  for(int i=0;i<3;i++)assertEquals("purchased",clientA.reconcile(ownerA,"purchased",tokenA));
  assertTrue(cache.boundActive(bindA));assertNotNull(saved[0]);
  logout(identity,cache);
  CMFLicenseSession.Session second=login(identity,fixture,b);
  CMFOfflineEntitlement.IdentityBinding bindB=cache.bindIdentity(ownerB);
  assertFalse(cache.boundActive(bindB));assertNull(cache.cachedReceipt(ownerA));
  String archivedA=prefs.getString("sealed-owner-v2-"+ownerA,"");
  assertFalse(archivedA.isEmpty());assertFalse(archivedA.contains(tokenA));
  CMFPlayProtocolClient clientB=new CMFPlayProtocolClient(cache,identity.transport(second),bindB);
  try{clientB.reconcile(ownerB,"purchased",tokenA);fail("foreign receipt transferred");}catch(IOException expected){}
  assertFalse(cache.boundActive(bindB));
  // The new owner's sequence starts at one, independent of A's three issuances.
  assertEquals("purchased",clientB.reconcile(ownerB,"purchased",tokenB));assertTrue(cache.boundActive(bindB));
  try{clientA.reconcile(ownerA,"pending",null);fail("old account client still writable");}catch(GeneralSecurityException expected){}
  assertTrue(cache.boundActive(bindB));
  logout(identity,cache);
  CMFLicenseSession.Session restored=login(identity,fixture,a);
  CMFOfflineEntitlement.IdentityBinding restoredA=cache.bindIdentity(ownerA);
  assertEquals(tokenA,cache.cachedReceipt(ownerA));assertFalse(cache.boundActive(restoredA));
  assertEquals("unavailable",cache.observeBound(restoredA,"unavailable",null));
  // A prior signed lease remains a replay even after another account was selected.
  try{cache.acceptReceipt(saved[0],ownerA,tokenA,hash(tokenA),"purchased",true);fail("previous sequence accepted");}catch(GeneralSecurityException expected){}
  CMFPlayProtocolClient.Transport restoredTransport=identity.transport(restored);
  CMFPlayProtocolClient validA=new CMFPlayProtocolClient(cache,restoredTransport,restoredA);
  assertEquals("purchased",validA.reconcile(ownerA,"purchased",tokenA));assertTrue(cache.boundActive(restoredA));
  // Switch identity after the server response but before the old client writes.
  CMFPlayProtocolClient late=new CMFPlayProtocolClient(cache,(path,body)->{
   JSONObject result=restoredTransport.post(path,body);
   if(path.equals("/redeem"))cache.bindIdentity(ownerB);
   return result;
  },restoredA);
  try{late.refresh(ownerA,tokenA);fail("late response authorized previous owner");}catch(GeneralSecurityException expected){}
  assertFalse(cache.boundActive(restoredA));assertEquals(tokenB,cache.cachedReceipt(ownerB));
  assertFalse(cache.boundActive(cache.boundIdentity()));
  logout(identity,cache);
  CMFLicenseSession.Session last=login(identity,fixture,b);
  CMFOfflineEntitlement.IdentityBinding finalB=cache.bindIdentity(ownerB);
  assertEquals(tokenB,cache.cachedReceipt(ownerB));assertFalse(cache.boundActive(finalB));
  CMFPlayProtocolClient finalClient=new CMFPlayProtocolClient(cache,identity.transport(last),finalB);
  assertEquals("purchased",finalClient.reconcile(ownerB,"purchased",tokenB));assertTrue(cache.boundActive(finalB));
  CMFOfflineEntitlement reopened=new CMFOfflineEntitlement(app);
  assertTrue(reopened.boundActive(reopened.boundIdentity()));
  assertEquals("preserve-accounting-sentinel",unrelated.getString("archive",""));
  logout(identity,cache);
  assertNull(new CMFOfflineEntitlement(app).boundIdentity());
 }
}
