package com.postmortem.climapixel;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Al salir de la app, el widget toma la zona elegida y el clima más nuevo.
    @Override
    public void onStop() {
        super.onStop();
        ClimaWidget.requestUpdate(this);
    }
}
