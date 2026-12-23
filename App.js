import {
  getStateFromPath,
  NavigationContainer,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  AppRegistry,
  Platform,
  UIManager,
  useWindowDimensions,
  View,
} from "react-native";
import { Provider as PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import {
  Provider as ReduxProvider,
  useDispatch,
  useSelector,
} from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import Subject from "./components/NewSubject";
import BottomNavBar from "./navigation/BottomNavBar";
import { loadEvents } from "./redux/actions/eventActions";
import { persistor, store } from "./redux/store";
import AboutUs from "./screens/dashboardScreens/AboutUs";
import Config from "./screens/dashboardScreens/Config";
import Contact from "./screens/dashboardScreens/Contact";
import EventScreen from "./screens/dashboardScreens/Eventos";
import FreqScreen from "./screens/dashboardScreens/Frequencia";
import SubjectScreen from "./screens/dashboardScreens/Materias";
import NotasScreen from "./screens/dashboardScreens/Notas";
import SigaScreen from "./screens/dashboardScreens/Siga";
import Details from "./screens/Details";
import EditScreen from "./screens/EditScreen";
import RestaurantNotice from "./screens/RestaurantNotice";
import Welcome from "./screens/Welcome";
import { CombinedDarkThemes, CombinedDefaultThemes } from "./theme/Themes";
import {
  useFonts,
  RobotoCondensed_300Light,
  RobotoCondensed_300Light_Italic,
  RobotoCondensed_400Regular,
  RobotoCondensed_400Regular_Italic,
  RobotoCondensed_700Bold,
  RobotoCondensed_700Bold_Italic,
} from "@expo-google-fonts/roboto-condensed";
import Links from "./screens/dashboardScreens/Links";
import * as Sentry from "@sentry/react-native";
import RuSyncScreen from "./screens/dashboardScreens/RuSyncScreen";
import Constants from "expo-constants";
import * as Application from "expo-application";
import {
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  setNotificationHandler,
} from "./helpers/notifications";

if (Platform.OS !== "web") {
  Sentry.init({
    dsn: "https://c1a9d3d02d424eaa91ee720bd5225f83@o4505104445079552.ingest.sentry.io/4505104464805888",
    enabled: !__DEV__,
    debug: __DEV__,
    dist: Application.nativeBuildVersion,
    release: Constants.expoConfig.android.package +
      "@" + Constants.expoConfig.version +
      "+" + Constants.expoConfig.android.versionCode.toString(),
  });
}

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const HomeStackRoutes = createStackNavigator();

const webLinking = {
  prefixes: [],
  config: {
    screens: {
      Welcome: "boas-vindas",
      BottomNav: {
        screens: {
          HomeTab: {
            screens: {
              Home: "",
            },
          },
          CalendarTab: {
            screens: {
              Calendar: "planner",
            },
          },
          Dashboard: {
            screens: {
              Task: "menu",
            },
          },
          RestaurantTab: {
            screens: {
              RestaurantMenu: "ru",
            },
          },
        },
      },
      Event: "atividade",
      EditScreen: "editar",
      RestaurantNotice: "ru/aviso",
      Subject: "media",
      Configurações: "configuracoes",
      AboutUs: "sobre",
      Links: "links",
      Contato: "contato",
      Eventos: "eventos",
      Materias: "materias",
      Notas: "notas",
      Frequencia: "frequencia",
      Siga: "siga",
      RuSync: "ru/saldo",
    },
  },
  getStateFromPath: (path, options) => {
    const isWelcome = store.getState().user?.user?.welcome;
    if (isWelcome && path !== "/boas-vindas") {
      return getStateFromPath("/boas-vindas", options);
    }
    return getStateFromPath(path, options);
  },
};

setNotificationHandler({
  handleNotification: async() => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

AppRegistry.registerComponent("X", () => App);

export default function App() {
  try {
    const notificationListener = useRef();
    const responseListener = useRef();

    useEffect(() => {
      notificationListener.current =
        addNotificationReceivedListener((notification) => {
          Toast.show({
            type: "success",
            text1: notification.request.content.title,
            text2: notification.request.content.body,
          });
        });

      responseListener.current =
        addNotificationResponseReceivedListener((response) => {
          console.log(response);
        });

      return () => {
        notificationListener.current?.remove();
        responseListener.current?.remove();
      };
    }, []);

    useEffect(() => {
      const nav = globalThis.navigator;
      if (
        Platform.OS === "web" &&
        !__DEV__ &&
        nav &&
        "serviceWorker" in nav
      ) {
        nav.serviceWorker.register("/sw.js").catch(() => {
          // Ignore service worker registration failures in restricted contexts.
        });
      }
    }, []);

    return (
      <SafeAreaProvider>
        <ReduxProvider store={store}>
          <PersistGate loading={null} persistor={persistor}>
            <Loader />
          </PersistGate>
        </ReduxProvider>
      </SafeAreaProvider>
    );
  } catch (error) {
    if (Platform.OS !== "web") {
      Sentry.captureException(error);
    } else {
      console.error(error);
    }
  }
}

function Loader() {
  const eventsSt = useSelector((state) => state.events);
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(loadEvents(eventsSt));
  }, [dispatch, eventsSt]);
  const user = useSelector((state) => state.user).user;
  const themeConfig = useSelector((state) => state.theme);
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === "web";
  const isWideWeb = isWeb && width > 540;

  let theme = themeConfig.isDark ?
    CombinedDarkThemes[themeConfig.themeIdx] :
    CombinedDefaultThemes[themeConfig.themeIdx];
  let [fontsLoaded] = useFonts({
    RobotoCondensed_300Light,
    RobotoCondensed_300Light_Italic,
    RobotoCondensed_400Regular,
    RobotoCondensed_400Regular_Italic,
    RobotoCondensed_700Bold,
    RobotoCondensed_700Bold_Italic,
  });
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: "#E8243C" }} />;
  }
  const appContent =
    <>
      <PaperProvider theme={theme}>
        <NavigationContainer
          theme={theme}
          linking={isWeb ? webLinking : undefined}
        >
          <HomeStackRoutes.Navigator
            initialRouteName={user.welcome ? "Welcome" : "BottomNav"}
            screenOptions={() => ({
              headerStyle: {
                backgroundColor: theme.colors.headerInactive,
              },
              headerTintColor: theme.colors.onHeaderInactive,
            })}
          >
            <HomeStackRoutes.Screen
              name="Welcome"
              component={Welcome}
              options={() => ({
                headerTitleAlign: "center",
                headerShown: false,
              })}
            />
            <HomeStackRoutes.Group screenOptions={{ headerShown: false }}>
              <HomeStackRoutes.Screen
                name="BottomNav"
                options={{
                  title: "\u{200B}",
                }}
                component={BottomNavBar}
              />
            </HomeStackRoutes.Group>
            <HomeStackRoutes.Screen
              name="Event"
              component={Details}
              options={() => ({
                headerTitleAlign: "center",
              })}
            />
            <HomeStackRoutes.Screen
              name="EditScreen"
              component={EditScreen}
              options={() => ({
                headerTitleAlign: "center",
              })}
            />
            <HomeStackRoutes.Screen
              name="RestaurantNotice"
              component={RestaurantNotice}
              options={({ route }) => ({
                title: route.params?.title || "Aviso",
              })}
            />
            <HomeStackRoutes.Screen
              name="Subject"
              component={Subject}
              options={() => ({
                title: "Média",
                headerTitleAlign: "center",
              })}
            />
            <HomeStackRoutes.Screen
              name="Configurações"
              component={Config} />
            <HomeStackRoutes.Screen
              name="AboutUs"
              options={() => ({
                title: "Sobre nós",
              })}
              component={AboutUs} />
            <HomeStackRoutes.Screen
              name="Links"
              options={() => ({
                title: "Links Úteis",
              })}
              component={Links} />
            <HomeStackRoutes.Screen
              name="Contato"
              component={Contact} />
            <HomeStackRoutes.Screen
              name="Eventos"
              component={EventScreen}
              options={() => ({
                title: "Eventos",
              })}
            />
            <HomeStackRoutes.Screen
              name="Materias"
              component={SubjectScreen}
              options={() => ({
                title: "Matérias",
              })}
            />
            <HomeStackRoutes.Screen
              name="Notas"
              component={NotasScreen}
              options={() => ({
                title: "Notas",
              })}
            />
            <HomeStackRoutes.Screen
              name="Frequencia"
              component={FreqScreen}
              options={() => ({
                title: "Frequência",
              })}
            />
            <HomeStackRoutes.Screen
              name="Siga"
              component={SigaScreen}
              options={() => ({
                title: "Siga",
              })}
            />
            <HomeStackRoutes.Screen
              name="RuSync"
              component={RuSyncScreen}
              options={() => ({
                title: "Sincronização do Saldo",
              })}
            />
          </HomeStackRoutes.Navigator>
        </NavigationContainer>
      </PaperProvider>
      <Toast bottomOffset={20} text1NumberOfLines={2} />
    </>;

  if (isWeb) {
    return (
      <>
        <StatusBar style={themeConfig.isDark ? "light" : "dark"} />
        <View
          style={{
            flex: 1,
            width: "100%",
            alignItems: "center",
            backgroundColor: theme.colors.surface2,
          }}
        >
          <View
            style={[
              {
                flex: 1,
                width: "100%",
                maxWidth: 540,
                overflow: "hidden",
                backgroundColor: theme.colors.surface1,
              },
              isWideWeb && {
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: theme.colors.surfaceVariant,
              },
            ]}
          >
            {appContent}
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar style={themeConfig.isDark ? "light" : "dark"} />
      {appContent}
    </>
  );
}
