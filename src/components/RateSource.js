import {Linking,Text} from 'react-native';
export function RateSource({c}){
 return <Text accessibilityRole="link" style={{fontSize:12,color:c.muted,paddingVertical:8}} onPress={()=>Linking.openURL('https://www.exchangerate-api.com')}>Rates By Exchange Rate API</Text>
}
