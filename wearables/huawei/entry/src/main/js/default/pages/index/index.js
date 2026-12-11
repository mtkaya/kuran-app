import storage from '@system.storage';
import device from '@system.device';
import { P2pClient, Message, Builder } from '../../common/wearengine.js';
import { PHONE_PACKAGE, PHONE_IDENTITY } from '../../common/peer.js';
import { createInbox } from '../../common/inbox.js';
import { scheduleView, clockTime, countdown } from '../../common/protocol.js';

const names = ['İmsak','Güneş','Öğle','İkindi','Akşam','Yatsı'];
export default {
  data: { round:true, page:'home', city:'Telefondan şehir seç', date:'—', nextName:'Vakit bekleniyor', nextTime:'—:—', remaining:'Telefondan eşitlenecek', status:'Henüz eşitlenmedi', lastSync:'—', rows:[] },
  onInit() {
    this.alive = true; this.visible = false; this.ready = false; this.registered = false; this.registering = false;
    this.packet = null; this.storageError = null;
    this.client = new P2pClient(); this.client.setPeerPkgName(PHONE_PACKAGE); this.client.setPeerFingerPrint(PHONE_IDENTITY);
    this.inbox = createInbox(storage, text => this.send(text), (packet, error) => { if(this.alive) { this.packet = packet; this.storageError = error; this.update(); } });
    device.getInfo({success:info => { if(this.alive) this.round = info.screenShape !== 'rect'; }});
    this.inbox.load(() => { this.ready = true; if(this.visible) this.register(); });
  },
  onShow() {
    this.visible = true; this.update();
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.update(), 1000);
    if (this.ready) this.register();
  },
  register() {
    if (!this.visible || !this.alive || this.registered || this.registering) return;
    this.registering = true;
    this.client.registerReceiver({
      onSuccess:() => { this.registering = false; this.registered = true; if(!this.visible || !this.alive) this.unregister(); },
      onFailure:() => { this.registering = false; if(this.alive) this.status = 'Telefon bağlantısı kurulamadı'; },
      onReceiveMessage:text => { if(this.alive && this.visible) this.inbox.receive(text); },
    });
  },
  unregister() {
    if (this.registered) { this.registered = false; this.client.unregisterReceiver({onSuccess:function () {}}); }
  },
  send(text) {
    if (!this.alive) return;
    const builder = new Builder(); builder.setDescription(text);
    const message = new Message(); message.builder = builder;
    this.client.send(message, {onSuccess:function () {}, onFailure:() => { if(this.alive) this.status = 'Telefona onay gönderilemedi'; }, onSendResult:function () {}});
  },
  update() {
    if (!this.alive) return;
    const view = scheduleView(this.packet, Date.now());
    this.city = this.packet ? this.packet.city.name : 'Telefondan şehir seç';
    this.date = view.day ? view.day.date : '—';
    this.rows = names.map((name,index) => ({name:name, time:clockTime(view.day,index)}));
    this.nextName = view.next ? (view.next.tomorrow ? 'Yarın · ' : '') + names[view.next.index] : 'Vakit bekleniyor';
    this.nextTime = view.next ? clockTime(view.next.day,view.next.index) : '—:—';
    this.remaining = view.next ? 'Kalan · ' + countdown(view.remaining) : view.status === 'stale' ? 'Telefondan güncel vakit al' : 'Telefondan eşitlenecek';
    this.status = this.storageError ? 'Kayıt doğrulanamadı' : view.status === 'ready' ? 'Telefondan kaydedildi' : view.status === 'stale' ? 'Vakitler güncel değil' : 'Henüz eşitlenmedi';
    this.lastSync = this.packet ? new Date(this.packet.rev + 180*60000).toISOString().slice(0,16).replace('T',' ') : '—';
  },
  showTimes() { this.page = this.page === 'daily' ? 'home' : 'daily'; },
  showInfo() { this.page = this.page === 'info' ? 'home' : 'info'; },
  onHide() { this.visible = false; if(this.timer) { clearInterval(this.timer); this.timer = null; } this.unregister(); },
  onDestroy() { this.alive = false; this.visible = false; if(this.timer) clearInterval(this.timer); this.unregister(); this.inbox.dispose(); },
};
