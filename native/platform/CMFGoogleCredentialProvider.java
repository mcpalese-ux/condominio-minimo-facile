package it.condominiominimofacile.app;

import android.app.Activity;
import android.content.Context;
import android.os.CancellationSignal;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.CustomCredential;
import androidx.credentials.Credential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.ClearCredentialException;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.net.URI;
import java.util.concurrent.Executor;
import java.util.function.Consumer;

/** Compile-time preparation only. Explicit gate cannot be changed by WebView,
 * Intent, preferences, backup or server response. No Google IDs configured. */
final class CMFGoogleCredentialProvider {
 private static final boolean REAL_AUTHENTICATION_ENABLED=false;
 private static final String WEB_CLIENT_ID="";
 private static final String VALIDATOR_ORIGIN="";
 static boolean configured(){
  return REAL_AUTHENTICATION_ENABLED&&WEB_CLIENT_ID.matches("[A-Za-z0-9_-]+\\.apps\\.googleusercontent\\.com")&&!VALIDATOR_ORIGIN.isEmpty();
 }
 static CMFLicenseSession createSession(){
  if(!configured())throw new IllegalStateException("authentication disabled");
  URI origin=URI.create(VALIDATOR_ORIGIN);
  return new CMFLicenseSession((path,bearer,body)->{
   if(!configured())throw new SecurityException("authentication disabled");
   if(path.startsWith("/identity/"))return CMFPlayHttpsTransport.identity(origin,path,bearer,body);
   return new CMFPlayHttpsTransport(origin,bearer).post(path,body);
  });
 }
 // Only an explicit native sign-in action may call this, never foreground refresh.
 static void request(Activity activity,String nonce,CancellationSignal cancellation,Executor callback,Consumer<String> success,Runnable failure){
  if(!configured()||activity==null||activity.isFinishing()||activity.isDestroyed()||nonce==null||!nonce.matches("[A-Za-z0-9_-]{43}")){failure.run();return;}
  GetSignInWithGoogleOption option=new GetSignInWithGoogleOption.Builder(WEB_CLIENT_ID).setNonce(nonce).build();
  GetCredentialRequest request=new GetCredentialRequest.Builder().addCredentialOption(option).build();
  CredentialManager.create(activity).getCredentialAsync(activity,request,cancellation,callback,new CredentialManagerCallback<GetCredentialResponse,GetCredentialException>(){
   @Override public void onResult(GetCredentialResponse response){
    try{
     Credential credential=response.getCredential();
     if(!(credential instanceof CustomCredential)||!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())){failure.run();return;}
     String token=GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken();
     if(token==null||token.isEmpty()||token.length()>8192){failure.run();return;}
     success.accept(token);
    }catch(Exception e){failure.run();}
   }
   @Override public void onError(GetCredentialException e){failure.run();}
  });
 }
 static void clear(Context context,Executor callback){
  if(!configured())return;
  CredentialManager.create(context).clearCredentialStateAsync(new ClearCredentialStateRequest(),null,callback,new CredentialManagerCallback<Void,ClearCredentialException>(){
   @Override public void onResult(Void ignored){}
   @Override public void onError(ClearCredentialException error){}
  });
 }
}
