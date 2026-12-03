package it.condominiominimofacile.app;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CMFDocumentsPlugin.class);
        registerPlugin(CMFLicensePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
