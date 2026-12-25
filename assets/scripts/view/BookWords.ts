const chapters = [
    ['Treat Shop', '甜点工坊', 'おやつ工房', '디저트 공방'],
    ['By the Sea', '海风小镇', '海辺の町', '바닷마을'],
    ['Forest Friends', '森林伙伴', '森の仲間', '숲속 친구'],
    ['Stargazers', '星空奇旅', '星空の旅', '별빛 여행'],
];
const titles = [
    '草莓汽水 牛角包猫 蜂蜜小熊 草莓兔 灯塔鲸 刨冰企鹅 茶杯章鱼 珊瑚小丑鱼 花花海龟 海角灯塔 莓果小狗 荷叶蛙 蘑菇刺猬 胡萝卜车 枫叶狐狸 月牙猫 太空小熊 甜心星环 蓝焰火箭 魔法猫头鹰',
    '苺ソーダ クロワッサン猫 はちみつくま 苺うさぎ 灯台くじら かき氷ペンギン ティーカップたこ クマノミ 花のウミガメ 岬の灯台 苺の子犬 葉っぱのカエル きのこハリネズミ にんじんカー もみじきつね 三日月ねこ 宇宙くま 星のリング 青いロケット 魔法のふくろう',
    '딸기소다 크루아상냥 꿀곰 딸기토끼 등대고래 빙수펭귄 찻잔문어 흰동가리 꽃거북 곶등대 딸기강아지 잎사귀개구리 버섯고슴도치 당근자동차 단풍여우 초승달냥 우주곰 고리행성 파란로켓 마법부엉이',
].map((s) => s.split(' '));
export const titleOf = (i: number, lang: number, name: string) => titles[lang - 1]?.[i] || name;
export const chapterOf = (i: number, lang: number) => chapters[i][lang];
export const book = {
    language: ['Language', '语言', '言語', '언어'],
    feedback: ['Send feedback', '意见反馈', 'お問い合わせ', '의견 보내기'],
    rating: ['Rate this game', '给游戏评分', 'レビューを書く', '평가하기'],
    privacy: ['Privacy policy', '隐私政策', 'プライバシー', '개인정보 처리방침'],
    terms: ['Terms of use', '用户协议', '利用規約', '이용약관'],
    write: ['Write email', '写邮件', 'メールを作成', '이메일 쓰기'],
    contact: [
        'Email us with your level and device model.',
        '请在邮件中说明关卡和设备型号。',
        'ステージと機種をお知らせください。',
        '스테이지와 기종을 함께 알려 주세요.',
    ],
    full: ['Read full text', '阅读完整条款', '全文を読む', '전문 보기'],
    support: ['Support center', '支持中心', 'サポート', '고객 지원'],
    options: ['Privacy options', '隐私选项', 'プライバシー設定', '개인정보 옵션'],
    privacyBody: [
        'Your progress, collection and preferences are stored on this device. There is no sign-in, photo import or cloud backup. Clearing app data erases these records.\n\nIf you email us, we use your address and what you send to answer you. Only include details needed for help.\n\nGoogle AdMob may preload videos when allowed. Google may process IP address, device IDs, interactions and diagnostics. Watching is optional. Contact us about your data below.',
        '游戏进度、挂件和设置保存在本机。无需登录，不读取相册，也不上传云存档。清除应用数据会删除本机记录。\n\n如你主动发送反馈，我们会使用你的邮箱地址和来信内容回复问题。请只提供排查所需的信息。\n\n获准请求广告后，Google AdMob 可能预加载视频。Google 可能处理 IP 地址、设备标识、互动及诊断信息。是否观看由你决定。有关数据的问题可通过下方邮箱联系。',
        '進行状況、コレクション、設定は端末に保存されます。ログイン、写真の読込、クラウド保存はありません。データを消すと記録は失われます。\n\nメールでのお問い合わせにはアドレスと本文を返信のために利用します。必要な情報のみお送りください。\n\nGoogle AdMob は許可後に広告を先読みする場合があります。Google は IP アドレス、端末識別子、操作情報や診断情報を処理する場合があります。視聴は任意です。',
        '진행 상황, 컬렉션과 설정은 기기에 저장됩니다. 로그인, 사진 불러오기 및 클라우드 저장 기능이 없습니다. 앱 데이터를 지우면 기록이 사라집니다.\n\n문의 시 답변을 위해 이메일 주소와 내용을 사용합니다. 필요한 정보만 보내 주세요.\n\nGoogle AdMob은 허용된 경우 광고를 미리 불러올 수 있습니다. Google에서 IP 주소, 기기 식별자, 상호작용과 진단 정보를 처리할 수 있습니다. 시청은 선택 사항입니다.',
    ],
    termsBody: [
        'Pindou is a free puzzle game for personal use. You can play and restart without paying. Charms have no cash value and cannot be traded.\n\nWhen a video is available, you may watch it to replace a blocked hand once per game. A reward is granted only on confirmation. It keeps your board and progress.\n\nKeep your local data safe. Uninstalling may erase progress. Do not disrupt the service or redistribute the game assets without permission. Contact us for help.',
        '趣味拼豆工坊供个人娱乐使用。游玩和重新开始均免费，挂件仅供游戏内收藏，不能兑换现金或交易。\n\n当所有豆块都放不下且有视频时，你可以自愿观看。收到奖励确认后更换手牌，保留棋盘和进度。每局限成功复活一次。\n\n请妥善保管本机数据，卸载可能导致进度丢失。请勿干扰服务或未经许可分发游戏素材。如有问题，可通过下方邮箱联系。',
        '本ゲームは個人で楽しむ無料パズルです。やり直しは無料です。アクセサリーの換金や交換はできません。\n\n手詰まり時に動画があれば任意で視聴できます。報酬確認後に手札だけを交換し、盤面と進行状況を保ちます。復活は１プレイ１回までです。\n\n削除時に記録が消える場合があります。サービスの妨害や無断での素材の配布はお控えください。',
        '개인용 무료 퍼즐 게임입니다. 다시 시작은 무료이며 장식은 현금 교환이나 거래가 불가능합니다.\n\n놓을 곳이 없을 때 영상이 있으면 선택해서 시청할 수 있습니다. 보상 확인 후 보드와 진행도를 유지하고 블록만 교체합니다. 부활은 한 판에 한 번입니다.\n\n삭제 시 기록을 잃을 수 있습니다. 서비스 방해나 게임 자료의 무단 배포를 삼가 주세요.',
    ],
};
