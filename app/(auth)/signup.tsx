import { View, Text, Button } from 'react-native'
import React from 'react'
import { router } from 'expo-router'

const signup = () => {
  return (
    <View>
      <Text>signup</Text>
      <Button title='Login Instead' onPress={()=> router.replace("/login")}/>
    </View>
  )
}

export default signup