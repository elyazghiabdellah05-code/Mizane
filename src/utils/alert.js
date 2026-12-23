// Alert.alert ne fait rien sur react-native-web : on passe par les boîtes du navigateur.
// Gère les deux cas utilisés dans l'app : message simple, ou annuler + confirmer.
import { Alert, Platform } from 'react-native';

export function showAlert(title, message, buttons) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const action = buttons?.find((b) => b.style !== 'cancel');
  if (!action) window.alert(text);
  else if (window.confirm(text)) action.onPress?.();
}
