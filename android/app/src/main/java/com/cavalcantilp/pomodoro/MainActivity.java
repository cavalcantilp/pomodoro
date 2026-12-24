package com.cavalcantilp.pomodoro;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin maison (plein écran) : à enregistrer avant l'initialisation du pont.
        registerPlugin(ScreenPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
