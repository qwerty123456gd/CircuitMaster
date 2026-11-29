package com.example.circuitmaster

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.example.circuitmaster.gacha.GachaController
import com.example.circuitmaster.ui.screen.MainContainerScreen
import com.example.circuitmaster.ui.screen.WelcomeScreen
import com.example.circuitmaster.ui.theme.CircuitMasterTheme
import com.example.circuitmaster.ui.theme.ThemeController
import com.example.circuitmaster.data.repository.CourseProgressController

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        GachaController.init(this)
        ThemeController.init(this)
        CourseProgressController.init(this)
        setContent {
            val darkTheme = ThemeController.resolveDarkTheme()
            CircuitMasterTheme(darkTheme = darkTheme) {
                var showWelcome by rememberSaveable { mutableStateOf(true) }

                if (showWelcome) {
                    WelcomeScreen(
                        onStartClicked = { showWelcome = false }
                    )
                } else {
                    MainContainerScreen()
                }
            }
        }
    }
}
