package it.condominiominimofacile.app;

import android.util.Base64;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Locale;

/** Internal native client for the validator protocol. Not a Capacitor plugin.
 * No configured issuer, server, account or payment activation in this candidate.
 */
final class CMFPlayProtocolClient {
 interface Transport { JSONObject post(String path, JSONObject request) throws Exception; }
 private final CMFOfflineEntitlement cache;
 private final Transport transport;
 CMFPlayProtocolClient(CMFOfflineEntitlement cache, Transport transport) {
  if(cache==null||transport==null)throw new IllegalArgumentException("missing dependency");
  this.cache=cache;this.transport=transport;
 }
 private static String hash(String value) throws Exception {
  byte[] bytes=MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
  StringBuilder out=new StringBuilder();for(byte b:bytes)out.append(String.format(Locale.ROOT,"%02x",b&255));return out.toString();
 }
 private static String encode(byte[] bytes){return Base64.encodeToString(bytes,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
 private static void validate(String owner,String token) throws GeneralSecurityException {
  if(owner==null||!owner.matches("[a-f0-9]{64}")||token==null||token.isEmpty()||token.length()>4096)
   throw new GeneralSecurityException("invalid authenticated scope");
 }
 // Owner comes from the authenticated native session, never JS or backup.
 // Caller runs on a worker thread. Failure is not a successful purchase.
 synchronized String refresh(String owner,String token) throws Exception {
  validate(owner,token);
  String device=cache.deviceId(),tokenHash=hash(token),key=encode(cache.publicDeviceKey());
  JSONObject c=transport.post("/challenge",new JSONObject().put("publicKey",key).put("token",token));
  String nonce=c.getString("nonce");
  long now=System.currentTimeMillis(),expiry=c.getLong("expires");
  if(!nonce.matches("[A-Za-z0-9_-]{43}")||!owner.equals(c.getString("owner"))||
     !device.equals(c.getString("device"))||!tokenHash.equals(c.getString("tokenHash"))||
     expiry<=now||expiry>now+240000L)throw new GeneralSecurityException("invalid challenge scope");
  byte[] challenge=("cmf-play-v1\n"+nonce+"\n"+owner+"\n"+device+"\n"+tokenHash).getBytes(StandardCharsets.UTF_8);
  String proof=encode(cache.proveDevice(challenge));
  JSONObject result=transport.post("/redeem",new JSONObject().put("nonce",nonce).put("publicKey",key).put("token",token).put("signature",proof));
  String status=result.getString("status");
  if("pending".equals(status)){
   if(!result.isNull("lease")||!result.isNull("revocation"))throw new GeneralSecurityException("unexpected authorization");
   return "pending"; // Never grant from this response.
  }
  if(!"purchased".equals(status)&&!"revoked".equals(status))throw new GeneralSecurityException("invalid response status");
  String field="purchased".equals(status)?"lease":"revocation",other="purchased".equals(status)?"revocation":"lease";
  if(!result.isNull(other))throw new GeneralSecurityException("ambiguous response");
  cache.acceptForPurchase(result.getString(field),owner,tokenHash,status);
  if("purchased".equals(status)&&!cache.activeFor(owner,tokenHash))throw new GeneralSecurityException("authorization not active");
  return status;
 }
 // Only for a known authenticated owner and purchase token after a transport failure.
 // The integration layer must never use this to override an explicit pending/revoked/none result.
 synchronized boolean offlineActive(String owner,String token){
  try{validate(owner,token);return cache.activeFor(owner,hash(token));}catch(Exception e){return false;}
 }
}
