package com.example.circuitmaster.ui.navigation

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Calculate
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material3.DrawerState
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.circuitmaster.gacha.GachaScreen
import com.example.circuitmaster.simulator.CircuitSimulatorScreen
import kotlinx.coroutines.launch

enum class AppRoute(
    val title: String,
    val icon: ImageVector
) {
    HOME("Главная", Icons.Outlined.Home),
    COURSE("Курс", Icons.Outlined.MenuBook),
    TEXTBOOKS("Учебники", Icons.Outlined.Science),
    TESTS("Задачки и тесты", Icons.Outlined.Quiz),
    CALCULATOR("Калькулятор", Icons.Outlined.Calculate),
    SIMULATOR("Симулятор", Icons.Outlined.Memory),
    BANNER("Баннер", Icons.Outlined.AutoAwesome)
}

@Composable
fun MainDrawerScaffold(
    drawerState: DrawerState,
    homeContent: @Composable () -> Unit,
    courseContent: @Composable () -> Unit,
    textbooksContent: @Composable () -> Unit,
    testsContent: @Composable () -> Unit,
    calculatorContent: @Composable () -> Unit,
    modifier: Modifier = Modifier
) {
    val scope = rememberCoroutineScope()
    var currentRoute by remember { mutableStateOf(AppRoute.HOME) }

    ModalNavigationDrawer(
        drawerState = drawerState,
        modifier = modifier,
        drawerContent = {
            ModalDrawerSheet {
                Spacer(modifier = Modifier.height(20.dp))
                Text(
                    text = "CircuitMaster",
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(horizontal = 20.dp, vertical = 12.dp)
                )
                HorizontalDivider(modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp))

                AppRoute.entries.forEach { route ->
                    val selected = currentRoute == route
                    NavigationDrawerItem(
                        icon = {
                            Icon(
                                imageVector = route.icon,
                                contentDescription = route.title
                            )
                        },
                        label = {
                            Text(
                                text = route.title,
                                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
                            )
                        },
                        selected = selected,
                        onClick = {
                            currentRoute = route
                            scope.launch { drawerState.close() }
                        },
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 2.dp),
                        colors = NavigationDrawerItemDefaults.colors(
                            selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                            selectedIconColor = MaterialTheme.colorScheme.onPrimaryContainer,
                            selectedTextColor = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                    )
                }
            }
        }
    ) {
        Scaffold(
            modifier = Modifier.padding(0.dp)
        ) { innerPadding ->
            when (currentRoute) {
                AppRoute.HOME -> homeContent()
                AppRoute.COURSE -> courseContent()
                AppRoute.TEXTBOOKS -> textbooksContent()
                AppRoute.TESTS -> testsContent()
                AppRoute.CALCULATOR -> calculatorContent()
                AppRoute.SIMULATOR -> CircuitSimulatorScreen(
                    modifier = Modifier.padding(innerPadding)
                )
                AppRoute.BANNER -> GachaScreen(
                    modifier = Modifier.padding(innerPadding)
                )
            }
        }
    }
}