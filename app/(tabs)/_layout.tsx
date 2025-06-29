import { View, Text } from "react-native";
import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const _layout = () => {
  return (
    <Tabs
    screenOptions={
                ({ route }) => ({
                    tabBarShowLabel: false,
                    tabBarStyle: {
                        borderTopWidth: 0,
                        // paddingVertical: 10
                        height: 70,
                        flexDirection:  "row",
                        justifyContent: "center",
                        alignItems: "center"
                    },
                    tabBarIcon: ({ focused, color }) => {
                        let IconName: any;
                        let label = "";
                        if (route.name === "index") {
                            IconName = "home"
                            label = "Home"
                        } else if (route.name === "contacts") {
                            IconName = "people"
                            label = "Contacts"
                        } else if (route.name === "calls") {
                            IconName = "call"
                            label = "Calls"
                        } else if (route.name === "chats") {
                            IconName = "chatbubbles"
                            label = "Chats"
                        }

                        return (
                            <View
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                borderRadius: 999,
                                justifyContent: "center",
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                marginTop: 10,
                                gap: 6,
                                width: 100,
                                height: 40
                            }}
                            >
                                <Ionicons name={IconName} size={24} color={focused ? "rgb(40, 144, 241)" : color} />
                
                                    <Text className={`${focused ?'rgb(40, 144, 241)' : color}`}>
                                        {label}
                                    </Text>
                            </View>
                        )
                    }
                })
            }
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: "Contacts",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="calls"
        options={{
          title: "Calls",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: "Chats",
          headerShown: false,
        }}
      />
    </Tabs>
  );
};

export default _layout;
