package com.arfhause.quran;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HuaweiPrayerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
