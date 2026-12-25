/* 晨露学习打卡 · 闹钟系统通知 Service Worker
 * 由页面注册后，闹钟通过 registration.showNotification() 发出，
 * 在 Windows 10 / macOS / Android 的系统通知中心显示（而非仅页面内 toast）。
 * 要求 HTTPS 或 localhost；file:// 下浏览器不提供 Service Worker。
 */
self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

/* 点击系统通知：聚焦已打开的应用并跳到打卡页；没有打开则新开窗口 */
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var target = './index.html#/checkin';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if ('focus' in c) {
          try { c.postMessage({ type: 'alarm-goto-checkin' }); } catch (err) { }
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    }));
});

/* 备用通道：页面 postMessage 请求展示通知（showNotification 不可直接调用时使用） */
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'show-alarm-notification' && d.title) {
    e.waitUntil(self.registration.showNotification(d.title, d.options || {}));
  }
});
