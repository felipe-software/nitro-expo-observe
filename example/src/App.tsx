import { ObserveRoot } from 'nitro-expo-observe'
import { ObserveNavigationContainer } from 'nitro-expo-observe/integrations/react-navigation'
import { createStackNavigator } from 'nitro-ui-navigation'
import { DetailsScreen } from './DetailsScreen'
import { HomeScreen } from './HomeScreen'

const Stack = createStackNavigator()

export function App() {
  return (
    <ObserveRoot>
      <ObserveNavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Nitro Expo Observe' }} />
          <Stack.Screen name="Details" component={DetailsScreen} />
        </Stack.Navigator>
      </ObserveNavigationContainer>
    </ObserveRoot>
  )
}
