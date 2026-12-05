package it.condominiominimofacile.app;

import android.os.SystemClock;
import org.json.JSONObject;
import java.security.GeneralSecurityException;

/** Native-only session contract. No credentials in preferences, JS or backups. */
final class CMFLicenseSession {
 interface Exchange {JSONObject post(String path,String bearer,JSONObject data) throws Exception;}
 interface Clock {long wall();long elapsed();}
 static final class Challenge {
  final long ticket,expires,deadline;
  final String nonce;
  private boolean used;
  private Challenge(long ticket,String nonce,long expires,long deadline){
   this.ticket=ticket;this.nonce=nonce;this.expires=expires;this.deadline=deadline;
  }
 }
 static final class Session {
  final String owner,bearer;
  final long expires,deadline;
  private Session(String owner,String bearer,long expires,long deadline){
   this.owner=owner;this.bearer=bearer;this.expires=expires;this.deadline=deadline;
  }
 }
 private final Exchange exchange;
 private final Clock clock;
 private long generation=0;
 private Session session;
 CMFLicenseSession(Exchange exchange){this(exchange,new Clock(){
  public long wall(){return System.currentTimeMillis();}
  public long elapsed(){return SystemClock.elapsedRealtime();}
 });}
 CMFLicenseSession(Exchange exchange,Clock clock){
  if(exchange==null||clock==null)throw new IllegalArgumentException("missing session dependency");
  this.exchange=exchange;this.clock=clock;
 }
 private boolean valid(long expires,long deadline){return clock.wall()<expires&&clock.elapsed()<deadline;}
 // Expiry is in server wall time. Derive a bounded local lifetime from the
 // server's own clock, subtracting the entire request duration. Never extend TTL
 // to compensate for client/server offset or backward local clock adjustment.
 private long localLifetime(JSONObject response,long started,long limit) throws Exception{
  long server=response.getLong("serverTime"),expiry=response.getLong("expires"),now=clock.wall();
  if(server<=0||expiry<=server||expiry-server>limit||server<now-120000L||server>now+120000L)throw new GeneralSecurityException("invalid server identity time");
  long elapsed=clock.elapsed()-started;
  if(elapsed<0||elapsed>=expiry-server)throw new GeneralSecurityException("identity response expired");
  return expiry-server-elapsed;
 }
 synchronized Session current(){
  if(session!=null&&!valid(session.expires,session.deadline)){session=null;generation++;}
  return session;
 }
 synchronized boolean isCurrent(Session candidate){return candidate!=null&&current()==candidate;}
 synchronized long start(){if(current()!=null)throw new IllegalStateException("already authenticated");return ++generation;}
 synchronized void cancel(long ticket){if(generation==ticket){generation++;session=null;}}
 synchronized Session invalidate(){Session old=session;session=null;generation++;return old;}
 private synchronized void require(long ticket) throws GeneralSecurityException {
  if(ticket!=generation)throw new GeneralSecurityException("stale identity operation");
 }
 Challenge challenge(long ticket) throws Exception {
  require(ticket);
  long started=clock.elapsed();
  JSONObject response=exchange.post("/identity/nonce",null,new JSONObject());
  String nonce=response.getString("nonce");
  if(!nonce.matches("[A-Za-z0-9_-]{43}"))throw new GeneralSecurityException("invalid identity nonce");
  long ttl=localLifetime(response,started,120000L);
  require(ticket);
  return new Challenge(ticket,nonce,clock.wall()+ttl,clock.elapsed()+ttl);
 }
 Session complete(Challenge challenge,String idToken) throws Exception {
  synchronized(this){
   if(challenge==null||challenge.used||!valid(challenge.expires,challenge.deadline))throw new GeneralSecurityException("expired or used nonce");
   require(challenge.ticket);challenge.used=true;
  }
  if(idToken==null||idToken.length()>8192||!idToken.matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+"))throw new GeneralSecurityException("invalid identity token");
  long started=clock.elapsed();
  JSONObject response=exchange.post("/identity/exchange",null,new JSONObject().put("idToken",idToken).put("nonce",challenge.nonce));
  String owner=response.getString("owner"),bearer=response.getString("bearer");
  if(!owner.matches("[a-f0-9]{64}")||!bearer.matches("[A-Za-z0-9_-]{43}"))throw new GeneralSecurityException("invalid identity session");
  long ttl=localLifetime(response,started,900000L);
  Session next=new Session(owner,bearer,clock.wall()+ttl,clock.elapsed()+ttl);
  synchronized(this){require(challenge.ticket);if(!valid(challenge.expires,challenge.deadline))throw new GeneralSecurityException("nonce expired");session=next;return session;}
 }
 void revoke(Session old) throws Exception {
  if(old!=null)exchange.post("/identity/logout",old.bearer,new JSONObject());
 }
 // Each validator call is bound to the exact current authenticated session.
 CMFPlayProtocolClient.Transport transport(Session bound){
  return (path,body)->{
   if(!isCurrent(bound))throw new GeneralSecurityException("identity session expired");
   JSONObject result=exchange.post(path,bound.bearer,body);
   if(!isCurrent(bound))throw new GeneralSecurityException("identity session changed");
   return result;
  };
 }
}
