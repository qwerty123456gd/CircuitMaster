package com.example.circuitmaster

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.example.circuitmaster.ui.screen.MainContainerScreen
import com.example.circuitmaster.ui.theme.CircuitMasterTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CircuitMasterTheme(darkTheme = true) {
                MainContainerScreen()
            }
        }
    }
}