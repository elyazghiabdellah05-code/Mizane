import { useCameraPermissions } from 'expo-camera';

export function useCameraPermission() {
  const [permission, requestPermission] = useCameraPermissions();

  const granted = Boolean(permission?.granted);
  const undetermined = !permission || (permission.status === 'undetermined' && !granted);
  const denied = Boolean(permission && !granted && !undetermined);

  return {
    granted,
    undetermined,
    denied,
    request: requestPermission,
  };
}