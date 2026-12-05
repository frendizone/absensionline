export function getDeviceId() {
  let deviceId = localStorage.getItem('device_id');
  if (!deviceId) {
    // Membuat ID unik (kombinasi random string dan timestamp)
    deviceId = 'dev-' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
    localStorage.setItem('device_id', deviceId);
  }
  return deviceId;
}