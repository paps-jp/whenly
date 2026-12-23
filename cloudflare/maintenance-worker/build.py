# whenly メンテナンス Worker の文言・ロゴの生成スクリプト。
# ロゴ(public/logo.png)を縮小して data URI にし、12言語の文言と一緒に src/generated.js を書き出す。
# 文言を変えたいときはこのファイルを編集して `python build.py` を実行する。処理の本体は src/index.js(手書き)。
import base64
import io
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, "..", ".."))

im = Image.open(os.path.join(REPO, "public", "logo.png")).convert("RGBA").resize((112, 112), Image.LANCZOS)
buf = io.BytesIO()
im.save(buf, "PNG", optimize=True)
LOGO_B64 = base64.b64encode(buf.getvalue()).decode()

MESSAGES = {
    "ja": {"title": "ただいまメンテナンス中です", "body": "whenly はサーバーの切り替え作業のため、一時的にご利用いただけません。数分後にもう一度お試しください。", "note": "すでに保存された回答やイベントはそのまま残っています。このページは自動的に再読み込みされます。", "retry": "再読み込み"},
    "en": {"title": "We're down for maintenance", "body": "whenly is temporarily unavailable while we switch servers. Please try again in a few minutes.", "note": "Your saved answers and events are safe. This page reloads automatically.", "retry": "Reload"},
    "ko": {"title": "현재 점검 중입니다", "body": "서버 전환 작업으로 whenly를 잠시 이용할 수 없습니다. 몇 분 후 다시 시도해 주세요.", "note": "저장된 답변과 이벤트는 그대로 보존됩니다. 이 페이지는 자동으로 새로고침됩니다.", "retry": "새로고침"},
    "zh": {"title": "系统维护中", "body": "whenly 正在切换服务器，暂时无法使用。请几分钟后再试。", "note": "已保存的回答和活动不会丢失。本页面会自动刷新。", "retry": "刷新"},
    "ru": {"title": "Идут технические работы", "body": "whenly временно недоступен: мы переносим сервер. Повторите попытку через несколько минут.", "note": "Сохранённые ответы и события не пропадут. Страница обновится автоматически.", "retry": "Обновить"},
    "ar": {"title": "الموقع قيد الصيانة حاليًا", "body": "whenly غير متاح مؤقتًا بسبب نقل الخادم. يرجى المحاولة مرة أخرى بعد بضع دقائق.", "note": "إجاباتك وفعالياتك المحفوظة آمنة. سيتم تحديث هذه الصفحة تلقائيًا.", "retry": "إعادة التحميل"},
    "hi": {"title": "अभी रखरखाव चल रहा है", "body": "सर्वर बदलने के कारण whenly कुछ समय के लिए उपलब्ध नहीं है। कृपया कुछ मिनट बाद फिर कोशिश करें।", "note": "आपके सहेजे गए जवाब और इवेंट सुरक्षित हैं। यह पेज अपने आप रीलोड होगा।", "retry": "रीलोड करें"},
    "es": {"title": "Estamos en mantenimiento", "body": "whenly no está disponible temporalmente mientras cambiamos de servidor. Inténtalo de nuevo en unos minutos.", "note": "Tus respuestas y eventos guardados están a salvo. Esta página se recargará automáticamente.", "retry": "Recargar"},
    "bn": {"title": "এখন রক্ষণাবেক্ষণ চলছে", "body": "সার্ভার পরিবর্তনের কারণে whenly সাময়িকভাবে বন্ধ আছে। কয়েক মিনিট পরে আবার চেষ্টা করুন।", "note": "আপনার সংরক্ষিত উত্তর ও ইভেন্ট নিরাপদে আছে। এই পেজটি স্বয়ংক্রিয়ভাবে রিলোড হবে।", "retry": "রিলোড"},
    "pt": {"title": "Estamos em manutenção", "body": "O whenly está temporariamente indisponível enquanto trocamos de servidor. Tente novamente em alguns minutos.", "note": "Suas respostas e eventos salvos estão seguros. Esta página recarrega automaticamente.", "retry": "Recarregar"},
    "id": {"title": "Sedang dalam pemeliharaan", "body": "whenly sementara tidak dapat diakses karena perpindahan server. Silakan coba lagi beberapa menit lagi.", "note": "Jawaban dan acara yang sudah tersimpan tetap aman. Halaman ini akan dimuat ulang otomatis.", "retry": "Muat ulang"},
    "uk": {"title": "Триває технічне обслуговування", "body": "whenly тимчасово недоступний: ми переносимо сервер. Спробуйте ще раз за кілька хвилин.", "note": "Збережені відповіді та події нікуди не зникнуть. Сторінка оновиться автоматично.", "retry": "Оновити"},
}

# 予告・計画メンテナンス用の文言。{when} は作業の日時(日本時間)、{reason} は作業内容に置き換わる。
#   label    … お知らせの見出し
#   upcoming … 作業の前にサイトの上部へ出す予告
#   ongoing  … 作業時間中、サイトがまだ見えているあいだに出す案内
#   reason   … 作業内容(お知らせに reason があるときだけ出す)
#   body     … 作業時間中、サイトが止まっているあいだのメンテナンス画面の本文
#   overrun  … 予定の終了時刻を過ぎてもサイトが止まっているときの本文
#   tz       … 日時のあとに添えるタイムゾーンの表記
ANNOUNCE = {
    "ja": {"label": "メンテナンスのお知らせ", "upcoming": "{when}にメンテナンスを行います。この間、whenly は一時的にご利用いただけません。", "ongoing": "ただいまメンテナンス作業中です。作業の予定は {when} です。一時的に接続できなくなることがあります。", "reason": "作業内容: {reason}", "body": "メンテナンス作業のため、whenly は一時的にご利用いただけません。作業の予定は {when} です。終わりしだい再開します。", "overrun": "作業が予定より長引いています。もうしばらくお待ちください。", "tz": "日本時間"},
    "en": {"label": "Scheduled maintenance", "upcoming": "whenly will be temporarily unavailable for maintenance on {when}.", "ongoing": "Maintenance is in progress, scheduled for {when}. The service may be briefly unavailable.", "reason": "Reason: {reason}", "body": "whenly is temporarily unavailable for maintenance, scheduled for {when}. The service will be back as soon as the work is finished.", "overrun": "The work is taking longer than planned. Please bear with us a little longer.", "tz": "Japan time"},
    "ko": {"label": "점검 안내", "upcoming": "{when}에 점검이 진행됩니다. 이 시간 동안 whenly를 일시적으로 이용할 수 없습니다.", "ongoing": "현재 점검 작업 중입니다. 작업 예정 시간은 {when}입니다. 일시적으로 접속이 되지 않을 수 있습니다.", "reason": "작업 내용: {reason}", "body": "점검 작업으로 whenly를 일시적으로 이용할 수 없습니다. 작업 예정 시간은 {when}입니다. 작업이 끝나는 대로 다시 이용하실 수 있습니다.", "overrun": "작업이 예정보다 길어지고 있습니다. 조금만 더 기다려 주세요.", "tz": "일본 시간"},
    "zh": {"label": "维护通知", "upcoming": "我们将于 {when} 进行维护，期间 whenly 暂时无法使用。", "ongoing": "目前正在进行维护，计划时间为 {when}，期间可能暂时无法访问。", "reason": "维护内容：{reason}", "body": "由于正在维护，whenly 暂时无法使用。计划维护时间为 {when}，完成后将立即恢复。", "overrun": "维护时间比预期更长，请再稍候片刻。", "tz": "日本时间"},
    "ru": {"label": "Технические работы", "upcoming": "{when} пройдут технические работы. В это время whenly будет временно недоступен.", "ongoing": "Сейчас идут технические работы. Плановое время: {when}. Сервис может быть временно недоступен.", "reason": "Причина: {reason}", "body": "whenly временно недоступен из-за технических работ. Плановое время работ: {when}. Сервис заработает сразу после их завершения.", "overrun": "Работы занимают больше времени, чем планировалось. Пожалуйста, подождите ещё немного.", "tz": "по японскому времени"},
    "ar": {"label": "إشعار صيانة", "upcoming": "ستُجرى أعمال صيانة في {when}، وسيكون whenly غير متاح مؤقتًا خلال هذه الفترة.", "ongoing": "تجري أعمال الصيانة حاليًا. الموعد المقرر: {when}. قد تتعذر الخدمة مؤقتًا.", "reason": "السبب: {reason}", "body": "whenly غير متاح مؤقتًا بسبب أعمال الصيانة. الموعد المقرر للأعمال: {when}. ستعود الخدمة فور انتهاء الأعمال.", "overrun": "تستغرق الأعمال وقتًا أطول من المتوقع. يرجى الانتظار قليلًا.", "tz": "بتوقيت اليابان"},
    "hi": {"label": "रखरखाव की सूचना", "upcoming": "{when} को रखरखाव किया जाएगा। इस दौरान whenly कुछ समय के लिए उपलब्ध नहीं रहेगा।", "ongoing": "अभी रखरखाव का काम चल रहा है। निर्धारित समय: {when}। सेवा कुछ समय के लिए उपलब्ध नहीं हो सकती।", "reason": "कारण: {reason}", "body": "रखरखाव के कारण whenly कुछ समय के लिए उपलब्ध नहीं है। काम का निर्धारित समय {when} है। काम पूरा होते ही सेवा फिर शुरू हो जाएगी।", "overrun": "काम में तय समय से ज़्यादा समय लग रहा है। कृपया थोड़ी देर और प्रतीक्षा करें।", "tz": "जापान समय"},
    "es": {"label": "Aviso de mantenimiento", "upcoming": "Realizaremos tareas de mantenimiento el {when}. Durante ese tiempo, whenly no estará disponible temporalmente.", "ongoing": "Estamos realizando tareas de mantenimiento. Horario previsto: {when}. El servicio puede no estar disponible temporalmente.", "reason": "Motivo: {reason}", "body": "whenly no está disponible temporalmente por mantenimiento. Horario previsto: {when}. El servicio volverá en cuanto terminen los trabajos.", "overrun": "Los trabajos están tardando más de lo previsto. Te pedimos un poco más de paciencia.", "tz": "hora de Japón"},
    "bn": {"label": "রক্ষণাবেক্ষণের বিজ্ঞপ্তি", "upcoming": "{when} রক্ষণাবেক্ষণের কাজ চলবে। এই সময়ে whenly সাময়িকভাবে ব্যবহার করা যাবে না।", "ongoing": "এখন রক্ষণাবেক্ষণের কাজ চলছে। নির্ধারিত সময়: {when}। সাময়িকভাবে সেবা বন্ধ থাকতে পারে।", "reason": "কারণ: {reason}", "body": "রক্ষণাবেক্ষণের কারণে whenly সাময়িকভাবে বন্ধ আছে। কাজের নির্ধারিত সময়: {when}। কাজ শেষ হলেই সেবা আবার চালু হবে।", "overrun": "কাজে নির্ধারিত সময়ের চেয়ে বেশি সময় লাগছে। অনুগ্রহ করে আরও কিছুক্ষণ অপেক্ষা করুন।", "tz": "জাপান সময়"},
    "pt": {"label": "Aviso de manutenção", "upcoming": "Faremos uma manutenção em {when}. Nesse período, o whenly ficará temporariamente indisponível.", "ongoing": "Manutenção em andamento. Horário previsto: {when}. O serviço pode ficar temporariamente indisponível.", "reason": "Motivo: {reason}", "body": "O whenly está temporariamente indisponível para manutenção. Horário previsto: {when}. O serviço volta assim que o trabalho terminar.", "overrun": "O trabalho está demorando mais do que o previsto. Pedimos um pouco mais de paciência.", "tz": "horário do Japão"},
    "id": {"label": "Pemberitahuan pemeliharaan", "upcoming": "Pemeliharaan akan dilakukan pada {when}. Selama waktu tersebut, whenly sementara tidak dapat digunakan.", "ongoing": "Pemeliharaan sedang berlangsung. Jadwal: {when}. Layanan mungkin sementara tidak dapat diakses.", "reason": "Alasan: {reason}", "body": "whenly sementara tidak dapat digunakan karena pemeliharaan. Jadwal pekerjaan: {when}. Layanan akan kembali segera setelah pekerjaan selesai.", "overrun": "Pekerjaan memakan waktu lebih lama dari rencana. Mohon tunggu sebentar lagi.", "tz": "waktu Jepang"},
    "uk": {"label": "Технічні роботи", "upcoming": "{when} відбудуться технічні роботи. У цей час whenly буде тимчасово недоступний.", "ongoing": "Зараз тривають технічні роботи. Запланований час: {when}. Сервіс може бути тимчасово недоступний.", "reason": "Причина: {reason}", "body": "whenly тимчасово недоступний через технічні роботи. Запланований час робіт: {when}. Сервіс запрацює одразу після їх завершення.", "overrun": "Роботи тривають довше, ніж планувалося. Будь ласка, зачекайте ще трохи.", "tz": "за японським часом"},
}
assert set(ANNOUNCE) == set(MESSAGES)
assert len({tuple(sorted(v)) for v in ANNOUNCE.values()}) == 1

# 種別(kind)ごとの文言。管理画面で選ぶ種別は power / maintenance / update / incident の 4 つ。
#   kindPower / kindUpdate … 作業内容として出す言葉(maintenance は作業内容を出さない)
#   incident*              … 種別が「障害」のときに label / upcoming / ongoing / body の代わりに使う
ANNOUNCE_KINDS = {
    "ja": {"kindPower": "電源設備の工事", "kindUpdate": "システムの更新", "incidentLabel": "障害のお知らせ", "incidentUpcoming": "{when}、障害のため whenly をご利用いただけない場合があります。ご不便をおかけします。", "incidentOngoing": "ただいま障害が発生しており、一時的にご利用いただけない場合があります。復旧までしばらくお待ちください。", "incidentBody": "障害のため、whenly は一時的にご利用いただけません。復旧までしばらくお待ちください。"},
    "en": {"kindPower": "electrical work", "kindUpdate": "system update", "incidentLabel": "Service notice", "incidentUpcoming": "whenly may be unavailable on {when} due to an incident. We apologize for the inconvenience.", "incidentOngoing": "We are experiencing an incident, and the service may be temporarily unavailable. Please try again shortly.", "incidentBody": "whenly is temporarily unavailable due to an incident. Please try again shortly."},
    "ko": {"kindPower": "전원 설비 공사", "kindUpdate": "시스템 업데이트", "incidentLabel": "장애 안내", "incidentUpcoming": "{when}, 장애로 인해 whenly를 이용하지 못할 수 있습니다. 불편을 드려 죄송합니다.", "incidentOngoing": "현재 장애가 발생하여 일시적으로 이용하지 못할 수 있습니다. 복구될 때까지 잠시 기다려 주세요.", "incidentBody": "장애로 인해 whenly를 일시적으로 이용할 수 없습니다. 복구될 때까지 잠시 기다려 주세요."},
    "zh": {"kindPower": "电力设备施工", "kindUpdate": "系统更新", "incidentLabel": "故障通知", "incidentUpcoming": "{when} 期间，whenly 可能因故障无法使用。给您带来不便，敬请谅解。", "incidentOngoing": "目前发生故障，可能暂时无法使用。请稍候，我们正在恢复。", "incidentBody": "由于发生故障，whenly 暂时无法使用。请稍候，我们正在恢复。"},
    "ru": {"kindPower": "работы на электрооборудовании", "kindUpdate": "обновление системы", "incidentLabel": "Сбой в работе", "incidentUpcoming": "{when} whenly может быть недоступен из-за сбоя. Приносим извинения за неудобства.", "incidentOngoing": "Сейчас произошёл сбой, и сервис может быть временно недоступен. Пожалуйста, подождите — мы восстанавливаем работу.", "incidentBody": "whenly временно недоступен из-за сбоя. Пожалуйста, подождите — мы восстанавливаем работу."},
    "ar": {"kindPower": "أعمال في التجهيزات الكهربائية", "kindUpdate": "تحديث النظام", "incidentLabel": "إشعار عطل", "incidentUpcoming": "قد يتعذر استخدام whenly في {when} بسبب عطل. نعتذر عن الإزعاج.", "incidentOngoing": "يوجد عطل حاليًا، وقد تتعذر الخدمة مؤقتًا. يرجى الانتظار حتى تعود الخدمة.", "incidentBody": "whenly غير متاح مؤقتًا بسبب عطل. يرجى الانتظار حتى تعود الخدمة."},
    "hi": {"kindPower": "बिजली उपकरणों का काम", "kindUpdate": "सिस्टम अपडेट", "incidentLabel": "गड़बड़ी की सूचना", "incidentUpcoming": "{when} को गड़बड़ी के कारण whenly उपलब्ध नहीं हो सकता। असुविधा के लिए खेद है।", "incidentOngoing": "अभी गड़बड़ी हुई है और सेवा कुछ समय के लिए उपलब्ध नहीं हो सकती। कृपया ठीक होने तक प्रतीक्षा करें।", "incidentBody": "गड़बड़ी के कारण whenly कुछ समय के लिए उपलब्ध नहीं है। कृपया ठीक होने तक प्रतीक्षा करें।"},
    "es": {"kindPower": "trabajos en la instalación eléctrica", "kindUpdate": "actualización del sistema", "incidentLabel": "Aviso de incidencia", "incidentUpcoming": "Es posible que whenly no esté disponible el {when} debido a una incidencia. Disculpa las molestias.", "incidentOngoing": "Hay una incidencia en curso y el servicio puede no estar disponible temporalmente. Espera a que se restablezca.", "incidentBody": "whenly no está disponible temporalmente debido a una incidencia. Espera a que se restablezca."},
    "bn": {"kindPower": "বৈদ্যুতিক সরঞ্জামের কাজ", "kindUpdate": "সিস্টেম আপডেট", "incidentLabel": "ত্রুটির বিজ্ঞপ্তি", "incidentUpcoming": "{when} ত্রুটির কারণে whenly ব্যবহার করা নাও যেতে পারে। অসুবিধার জন্য দুঃখিত।", "incidentOngoing": "এখন একটি ত্রুটি দেখা দিয়েছে, সাময়িকভাবে সেবা বন্ধ থাকতে পারে। ঠিক না হওয়া পর্যন্ত অনুগ্রহ করে অপেক্ষা করুন।", "incidentBody": "ত্রুটির কারণে whenly সাময়িকভাবে বন্ধ আছে। ঠিক না হওয়া পর্যন্ত অনুগ্রহ করে অপেক্ষা করুন।"},
    "pt": {"kindPower": "obras na instalação elétrica", "kindUpdate": "atualização do sistema", "incidentLabel": "Aviso de falha", "incidentUpcoming": "O whenly pode ficar indisponível em {when} devido a uma falha. Pedimos desculpas pelo transtorno.", "incidentOngoing": "Há uma falha em andamento e o serviço pode ficar temporariamente indisponível. Aguarde o restabelecimento.", "incidentBody": "O whenly está temporariamente indisponível devido a uma falha. Aguarde o restabelecimento."},
    "id": {"kindPower": "pekerjaan instalasi listrik", "kindUpdate": "pembaruan sistem", "incidentLabel": "Pemberitahuan gangguan", "incidentUpcoming": "whenly mungkin tidak dapat digunakan pada {when} karena gangguan. Mohon maaf atas ketidaknyamanannya.", "incidentOngoing": "Sedang terjadi gangguan dan layanan mungkin sementara tidak dapat diakses. Mohon tunggu hingga pulih.", "incidentBody": "whenly sementara tidak dapat digunakan karena gangguan. Mohon tunggu hingga pulih."},
    "uk": {"kindPower": "роботи на електрообладнанні", "kindUpdate": "оновлення системи", "incidentLabel": "Збій у роботі", "incidentUpcoming": "{when} whenly може бути недоступний через збій. Перепрошуємо за незручності.", "incidentOngoing": "Зараз стався збій, і сервіс може бути тимчасово недоступний. Будь ласка, зачекайте — ми відновлюємо роботу.", "incidentBody": "whenly тимчасово недоступний через збій. Будь ласка, зачекайте — ми відновлюємо роботу."},
}
assert set(ANNOUNCE_KINDS) == set(MESSAGES)
assert len({tuple(sorted(v)) for v in ANNOUNCE_KINDS.values()}) == 1
for _l in ANNOUNCE:
    ANNOUNCE[_l].update(ANNOUNCE_KINDS[_l])

dump = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
out = (
    "// build.py が生成するファイル。直接編集せず build.py を直して `python build.py` を実行する。\n\n"
    f'export const LOGO = "data:image/png;base64,{LOGO_B64}";\n\n'
    f"export const MESSAGES = {dump(MESSAGES)};\n\n"
    f"export const ANNOUNCE = {dump(ANNOUNCE)};\n"
)
os.makedirs(os.path.join(ROOT, "src"), exist_ok=True)
with open(os.path.join(ROOT, "src", "generated.js"), "w", encoding="utf-8", newline="\n") as f:
    f.write(out)
print("logo inline chars:", len(LOGO_B64), "| generated.js bytes:", len(out.encode()))
