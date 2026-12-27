/* 晨露学习打卡 · 闹钟系统通知 Service Worker
 * 由页面注册后，闹钟通过 registration.showNotification() 发出，
 * 并带交互按钮「开始计时 / 结束计时」「延迟10分钟」，直接显示在 Windows 10 通知中心。
 * 要求 HTTPS 或 localhost；file:// 下浏览器不提供 Service Worker。
 */
self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

/* 把通知按钮的点击结果投递给已打开的应用页面，由页面执行计时/延迟逻辑 */
function deliverAlarmAction(msg) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(function (list) {
      if (list.length) {
        list.forEach(function (c) {
          try { c.postMessage(msg); } catch (err) { }
        });
        return;
      }
      return self.clients.openWindow('./index.html#/checkin').then(function (c) {
        if (!c) return;
        return new Promise(function (r) { setTimeout(r, 600); })
          .then(function () { try { c.postMessage(msg); } catch (err) { } });
      });
    });
}

/* 点击系统通知或其交互按钮 */
self.addEventListener('notificationclick', function (e) {
  var n = e.notification;
  var action = e.action || '';
  var data = n.data || {};
  n.close();
  if (action === 'alarm-start-timer' || action === 'alarm-end-timer' || action === 'alarm-snooze') {
    e.waitUntil(deliverAlarmAction({ type: 'alarm-action', action: action, alarm: data.alarm || null }));
    return;
  }
  /* 点击通知正文：聚焦已打开的应用并跳到打卡页；没有打开则新开窗口 */
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if ('focus' in c) {
          try { c.postMessage({ type: 'alarm-goto-checkin' }); } catch (err) { }
          return c.focus();
        }
      }
      return self.clients.openWindow('./index.html#/checkin');
    }));
});

/* 备用通道：页面 postMessage 请求展示通知（showNotification 不可直接调用时使用） */
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'show-alarm-notification' && d.title) {
    e.waitUntil(self.registration.showNotification(d.title, d.options || {}));
  }
});
