import type { GalleryItem, QuizQuestion } from '../types';

export type ForeignLang = 'en' | 'ko' | 'zh';

export type GalleryTranslationFields = Pick<GalleryItem, 'title' | 'caption' | 'story' | 'dateLabel'>;
export type QuizTranslationFields = Omit<QuizQuestion, 'id' | 'correctIndex'>;

export const CATEGORY_TRANSLATIONS: Record<ForeignLang, Record<string, string>> = {
  en: {
    Bersama: 'Together',
    Favorit: 'Favorite',
    Jalan: 'Trips',
    Kuliner: 'Food & Drinks',
    Spesial: 'Special',
  },
  ko: {
    Bersama: '함께',
    Favorit: '최애',
    Jalan: '여행',
    Kuliner: '맛집',
    Spesial: '특별',
  },
  zh: {
    Bersama: '相伴',
    Favorit: '最爱',
    Jalan: '出游',
    Kuliner: '美食',
    Spesial: '特别',
  },
};

export function translateCategory(rawCategory: string, lang: ForeignLang): string {
  const key = (rawCategory || '').trim();
  const map = CATEGORY_TRANSLATIONS[lang];
  if (map[key]) return map[key];
  const ci = Object.keys(map).find((k) => k.toLowerCase() === key.toLowerCase());
  return ci ? map[ci] : rawCategory;
}

export function buildGalleryTranslations(
  lang: ForeignLang,
  r: string,
): Record<string, GalleryTranslationFields> {
  if (lang === 'en') {
    return {
      'mem-1': {
        title: 'A Sweet Smile & Wink',
        caption: 'Leaning close together always turns an ordinary moment into the warmest memory.',
        story: 'The simplest moments like sitting side by side and laughing at the camera are the hardest to forget. Even the winking mascot behind us looks happy to join the memory.',
        dateLabel: 'Sweet Memory',
      },
      'mem-2': {
        title: 'Quiet Holding Hands',
        caption: 'No big words needed. Simply holding hands already feels like home.',
        story: 'In the middle of busy days there is a calm comfort whenever our hands meet. Simple yet a gentle reminder that neither of us walks alone.',
        dateLabel: 'Warmth',
      },
      'mem-3': {
        title: 'Two Matcha Bobas',
        caption: 'Two sweet matcha cups and matching peace signs that never fail to bring a smile.',
        story: 'The happiest memories always grow out of spontaneous little plans. Relaxing with favorite drinks and laughing until we lose track of time.',
        dateLabel: 'Fun Moment',
      },
      'mem-4': {
        title: 'Our Mirror Pose',
        caption: 'One quick mirror shot that captures our effortless silliness just as we are.',
        story: 'Never fails to be a favorite because the expressions are completely genuine. Here is to many more mirrors and new places waiting ahead of us.',
        dateLabel: 'Favorite',
      },
      'mem-5': {
        title: 'Evening Laughter',
        caption: 'A cheerful pose at the end of the day that always feels cozy to look back on.',
        story: `No matter how tiring the day was a warm evening chat always ends it with a smile. Happy 20th birthday ${r}. May your bright spirit always shine.`,
        dateLabel: 'Warm Night',
      },
      'mem-6': {
        title: 'Close-Up Together',
        caption: 'Playful glasses pose beneath a warm wooden roof.',
        story: 'Sometimes a close-up shot without posing too much captures our warmth most honestly.',
        dateLabel: 'Close Moment',
      },
      'mem-7': {
        title: 'Four Mirror Poses',
        caption: 'One lively collage from shy smiles to goofy faces.',
        story: 'Inside these four little squares every fun side of us fits neatly in one simple frame.',
        dateLabel: 'Fun Collage',
      },
      'mem-8': {
        title: 'Blue Mountain Sky',
        caption: 'Wide green terraces glowing beneath a clear sunny sky.',
        story: 'Seeing a view this peaceful always reminds me how lovely long trips are with the right person.',
        dateLabel: 'Calm Nature',
      },
      'mem-9': {
        title: 'Starlit Garden Night',
        caption: 'Pausing for a moment beneath warm garden lights.',
        story: 'Cool night air and quiet laughter made this short evening walk feel effortlessly longer.',
        dateLabel: 'Night Stroll',
      },
      'mem-10': {
        title: 'Emerald Lake & Hills',
        caption: 'A serene lake framed by rolling green hills.',
        story: 'A peaceful landscape saved as a keepsake of the road we traveled side by side.',
        dateLabel: 'Journey',
      },
      'mem-11': {
        title: 'Two Drinks on Orange Sofa',
        caption: 'Taking an easy break with two chilled glasses.',
        story: 'Unhurried chats in a cozy cafe corner are always the best escape between busy days.',
        dateLabel: 'Chill Break',
      },
      'mem-12': {
        title: 'Bright Noon by the Lake',
        caption: 'Shielding our eyes from the sun while our smiles stay brightest.',
        story: 'The warm midday sun never dimmed the joy of snapping a photo along the quiet lakeshore.',
        dateLabel: 'Sunny Day',
      },
      'mem-13': {
        title: 'Pink Bougainvillea Bloom',
        caption: 'Vibrant pink blossoms matching our bright smiles.',
        story: 'Stopping for just a moment to capture the cheerful flowers along our afternoon walk.',
        dateLabel: 'Bloom Season',
      },
      'mem-14': {
        title: 'Peace Signs Under Wood',
        caption: 'Easy smiles inside a cozy wooden eatery.',
        story: 'Simple places always feel special whenever they are filled with stories and little laughs.',
        dateLabel: 'Easygoing',
      },
      'mem-15': {
        title: 'Quiet Seat by the Lake',
        caption: 'Sitting side by side on stone taking in the breeze and water.',
        story: 'Few words are ever needed when sitting peacefully together watching the calm lake surface.',
        dateLabel: 'Nature Memory',
      },
      'mem-16': {
        title: 'Peace Signs & Glasses',
        caption: 'A close-up filled with carefree style and honest laughter.',
        story: 'Spontaneous snapshots like this always give us a reason to smile when flipping through the album.',
        dateLabel: 'Spontaneous',
      },
      'mem-17': {
        title: 'Warm Yellow Wall',
        caption: 'A cheerful backdrop brightening both of our expressions.',
        story: 'Every new corner we visit always seems to give us one more reason to save a memory.',
        dateLabel: 'Afternoon Walk',
      },
      'mem-18': {
        title: 'Cafe Corner Dusk',
        caption: 'A relaxed pose near sunset after a long day.',
        story: 'Just sitting down and swapping stories is enough to bring our energy right back.',
        dateLabel: 'Warm Dusk',
      },
      'mem-19': {
        title: 'Shade Beneath the Trees',
        caption: 'Cool green canopy and our signature peace signs.',
        story: 'An unhurried outdoor walk that always feels light refreshing and joyful.',
        dateLabel: 'Shady Noon',
      },
      'mem-20': {
        title: 'Striped Mirror Reflection',
        caption: 'Matching maroon shirts in front of a playful mirror.',
        story: 'We never pass up a chance for a mirror selfie whenever we discover a new spot.',
        dateLabel: 'Favorite Mirror',
      },
      'mem-21': {
        title: 'Blue Light Dome Mirror',
        caption: 'A quirky convex mirror corner glowing blue at Plaza Ambarrukmo.',
        story: 'Convex mirrors always turn ordinary poses into something playful and unforgettable.',
        dateLabel: 'City Walk',
      },
      'mem-22': {
        title: 'Tiny Photobooth Print',
        caption: 'A printed keepsake strip ready to treasure forever.',
        story: 'Looking at a printed strip brings every burst of laughter from the booth right back to life.',
        dateLabel: 'Photobooth',
      },
      'mem-23': {
        title: 'High Angle Outdoors',
        caption: 'A bright overhead portrait carrying the exact same warm smile.',
        story: 'A simple pose enjoying the open air together without needing fancy plans.',
        dateLabel: 'Casual Day',
      },
      'mem-24': {
        title: 'Table Full of Stories',
        caption: 'Two warm bowls and refreshing drinks to recharge.',
        story: 'Every meal tastes even better when accompanied by lively stories from start to finish.',
        dateLabel: 'Dinner Together',
      },
      'mem-25': {
        title: 'Two Iced Coffees',
        caption: 'Sweet Fore Coffee companions for a bright afternoon.',
        story: 'Two chilled cups are more than enough to keep big plans and easy chats going.',
        dateLabel: 'Coffee Time',
      },
      'mem-26': {
        title: 'Golden Sunset Peak',
        caption: 'A warm silhouette as the sun sinks softly behind the ridge.',
        story: 'One of the calmest sunsets to remember as you step into this brand-new chapter.',
        dateLabel: 'Golden Hour',
      },
      'mem-27': {
        title: 'Full Mirror on Red Wall',
        caption: 'Head-to-toe shot beside our parked scooter on the road.',
        story: 'A brief stop along our ride that still felt too fun to leave out of the album.',
        dateLabel: 'On the Road',
      },
      'mem-28': {
        title: 'Warm Shoulder Lean',
        caption: 'Close and calm as if wishing time would slow down.',
        story: 'There is a quiet safety every time we pause and smile right beside each other.',
        dateLabel: 'Sweet Moment',
      },
      'mem-29': {
        title: 'Bright Smiles in Black',
        caption: 'Two effortless smiles captured in one simple frame.',
        story: 'This kind of honest laughter is what I hope to remember in every year to come.',
        dateLabel: 'Joyful Laugh',
      },
      'mem-30': {
        title: 'Evening Jackets Outside',
        caption: 'Late outdoor stories that still feel warm and familiar.',
        story: 'Chilly night air never matters when kept warm by easy conversation together.',
        dateLabel: 'Cool Night',
      },
      'mem-31': {
        title: 'Two Laptops & Coffee',
        caption: 'Productive hours paired with easy sips at Bento Coffee.',
        story: 'Assignments and plans always feel lighter when we work side by side.',
        dateLabel: 'Study Date',
      },
      'mem-32': {
        title: 'Rooftop City Lights',
        caption: 'Sparkling night streets glowing calmly below.',
        story: 'Taking in the city lights from above with quiet talk closed the day so sweetly.',
        dateLabel: 'City Night',
      },
      'mem-33': {
        title: 'Blue Cardigan at Night',
        caption: 'A soft smile before the evening gently winds down.',
        story: 'Every simple meetup leaves behind little stories that are always missed later.',
        dateLabel: 'Cozy Evening',
      },
      'mem-34': {
        title: 'Two Fresh Citrus Cups',
        caption: 'Peace signs behind bright refreshing drinks.',
        story: 'A quick snack break in the middle of the day always lifts the mood.',
        dateLabel: 'Drink Break',
      },
      'mem-35': {
        title: 'Crispy Chicken Lunch',
        caption: 'A comforting lunch paired with tall iced tea.',
        story: 'A simple favorite that never fails whenever we cannot decide what to eat.',
        dateLabel: 'Lunchtime',
      },
      'mem-36': {
        title: 'Cute Kurispi Mirror',
        caption: 'Playful poses in front of cute stickers at our go-to spot.',
        story: 'There is always an adorable corner for a photo even while waiting for our order.',
        dateLabel: 'Playful Style',
      },
      'mem-37': {
        title: 'Cheerful Wink Together',
        caption: 'Plaid shirt and a playful grin that never gets old.',
        story: 'Spontaneous expressions like this fill the whole album with good energy.',
        dateLabel: 'Cheerful',
      },
      'mem-38': {
        title: 'Night Street Mirror',
        caption: 'Red convex reflection along a quiet evening street.',
        story: 'Stopping briefly at a street mirror always gives us the most charming shot.',
        dateLabel: 'Unique Shot',
      },
      'mem-39': {
        title: 'Silly Restaurant Pose',
        caption: 'Eyes squeezed shut and hands up in light laughter.',
        story: 'Photos never have to look polished to feel wonderful to look back on.',
        dateLabel: 'Goofy Moment',
      },
      'mem-40': {
        title: 'Two Soft Ice Creams',
        caption: 'A simple sweet treat that always brightens the heart.',
        story: 'Sharing quick cones before heading home always feels warm and comforting.',
        dateLabel: 'Sweet Treat',
      },
      'mem-41': {
        title: 'Full Kurispi Chikin Meal',
        caption: 'Two iced teas and a hearty meal on the table.',
        story: 'A trusted favorite that keeps us full and fuels our afternoon stories.',
        dateLabel: 'Good Meal',
      },
      'mem-42': {
        title: 'Campus Hallway Pause',
        caption: 'Pausing briefly for a quick photo between classes.',
        story: 'Even short catch-ups on busy days always feel worth saving forever.',
        dateLabel: 'Daily Life',
      },
      'mem-43': {
        title: 'Never Bored Waiting',
        caption: 'Waiting time flies by alongside a kind smile.',
        story: 'Even an ordinary wait can turn into a sweet keepsake photo.',
        dateLabel: 'Waiting',
      },
      'mem-44': {
        title: 'Late Afternoon Crispy Chicken',
        caption: 'A simple table filled with warm dusk stories.',
        story: 'Easy talk over dinner is always the best closing note to a busy day.',
        dateLabel: 'Late Lunch',
      },
      'mem-45': {
        title: 'Maroon Shirt Mirror',
        caption: 'A warm closing portrait wrapping up the album sweetly.',
        story: `Here is to many more mirror photos and lovely journeys in your 20th year ${r}.`,
        dateLabel: 'Special',
      },
    };
  }

  if (lang === 'ko') {
    return {
      'mem-1': {
        title: '미소와 귀여운 윙크',
        caption: '어깨에 기대어 함께 찍은 평범한 순간이 가장 따뜻한 추억이 됩니다.',
        story: '나란히 앉아 웃으며 찍은 사진이 오히려 가장 오래 기억에 남아요. 뒤에서 함께 윙크하는 마스코트까지 오늘의 기분을 닮아 있네요.',
        dateLabel: '달콤한 기억',
      },
      'mem-2': {
        title: '마음을 놓이게 하는 손',
        caption: '많은 말이 필요 없이 손을 마주 잡는 것만으로도 충분히 따뜻해요.',
        story: '분주한 하루 속에서도 서로의 손이 맞닿으면 조용한 평온이 찾아옵니다. 소박하지만 늘 함께라는 든든한 기억이에요.',
        dateLabel: '온기',
      },
      'mem-3': {
        title: '둘이서 마시는 말차 보바',
        caption: '달콤한 말차 두 잔과 언제 봐도 미소가 지어지는 브이 포즈.',
        story: '가장 즐거운 순간은 언제나 소소한 즉흥 계획에서 시작됩니다. 좋아하는 음료를 나누며 시간 가는 줄 모르고 웃었던 날이에요.',
        dateLabel: '즐거운 순간',
      },
      'mem-4': {
        title: '우리의 거울 셀카',
        caption: '있는 그대로의 장난스럽고 편한 모습을 담아낸 거울 한 컷.',
        story: '꾸밈없는 표정이 살아 있어서 언제 꺼내 봐도 가장 좋아하는 사진이에요. 앞으로도 함께 남길 거울 사진이 더 많아지길 바라요.',
        dateLabel: '최애 사진',
      },
      'mem-5': {
        title: '웃음이 가득한 밤',
        caption: '하루 끝을 기분 좋게 마무리해 준 발랄한 포즈와 따뜻한 기억.',
        story: `아무리 지친 하루라도 밤에 나누는 편한 대화는 늘 미소로 마무리됩니다. 스무 번째 생일을 축하해요 ${r}. 늘 밝은 미소가 함께하길 바라요.`,
        dateLabel: '따뜻한 밤',
      },
      'mem-6': {
        title: '가까이 담긴 우리',
        caption: '따뜻한 나무 지붕 아래 안경을 쓰고 장난스럽게 찍은 한 컷.',
        story: '꾸미지 않고 가까이 담은 사진이 오히려 우리의 다정한 분위기를 가장 솔직하게 보여 줘요.',
        dateLabel: '가까운 순간',
      },
      'mem-7': {
        title: '거울 속 네 가지 표정',
        caption: '수줍은 미소부터 장난기 가득한 포즈까지 담은 네 컷 콜라주.',
        story: '작은 네 칸 안에 우리의 즐거운 모습이 고스란히 담긴 소중한 프레임이에요.',
        dateLabel: '네 컷 콜라주',
      },
      'mem-8': {
        title: '푸른 하늘과 산',
        caption: '맑은 날 아래 끝없이 펼쳐진 초록빛 계단식 풍경.',
        story: '이렇게 고요한 풍경을 볼 때마다 좋은 사람과 멀리 떠나는 여행이 얼마나 행복한지 느끼게 돼요.',
        dateLabel: '고요한 자연',
      },
      'mem-9': {
        title: '별빛 같은 밤 정원',
        caption: '따뜻한 정원 조명 아래 잠시 걸음을 멈춘 순간.',
        story: '선선한 밤공기와 잔잔한 웃음 덕분에 짧은 산책도 오래도록 기억에 남았어요.',
        dateLabel: '밤 산책',
      },
      'mem-10': {
        title: '언덕 너머 초록 호수',
        caption: '눈과 마음을 편안하게 해 주는 호수와 능선 풍경.',
        story: '함께 걸어온 길을 기억하게 해 주는 아름다운 자연의 한 페이지예요.',
        dateLabel: '여행 기록',
      },
      'mem-11': {
        title: '주황 소파의 두 잔',
        caption: '시원한 음료 두 잔과 함께한 여유로운 휴식 시간.',
        story: '아늑한 카페 구석에서 서두르지 않고 나누는 대화가 가장 좋은 쉼표가 돼요.',
        dateLabel: '여유 시간',
      },
      'mem-12': {
        title: '눈부신 낮의 호숫가',
        caption: '햇살을 가려도 미소만큼은 가장 환하게 빛난 오후.',
        story: '따뜻한 햇살 아래 호숫가에서 남긴 사진이 여전히 기분 좋게 떠올라요.',
        dateLabel: '맑은 오후',
      },
      'mem-13': {
        title: '분홍빛 부겐빌레아',
        caption: '환한 미소와 참 잘 어울렸던 화사한 꽃 배경.',
        story: '길을 걷다 예쁜 꽃을 보고 잠시 멈춰 서서 담아 둔 예쁜 순간이에요.',
        dateLabel: '꽃 피는 날',
      },
      'mem-14': {
        title: '따뜻한 식당의 브이',
        caption: '포근한 나무 인테리어 아래 지은 편안한 미소.',
        story: '소박한 곳이라도 작은 이야기와 웃음이 채워지면 언제나 특별해져요.',
        dateLabel: '편안함',
      },
      'mem-15': {
        title: '호숫가에 나란히',
        caption: '바위 위에 앉아 잔잔한 바람과 물결을 바라본 순간.',
        story: '고요한 호수를 함께 바라보며 앉아 있을 땐 많은 말이 필요하지 않았어요.',
        dateLabel: '자연의 기억',
      },
      'mem-16': {
        title: '안경과 브이 포즈',
        caption: '꾸밈없는 스타일과 유쾌한 웃음이 가득한 클로즈업.',
        story: '이런 자연스러운 사진 덕분에 앨범을 펼칠 때마다 미소가 번져요.',
        dateLabel: '자연스러운 컷',
      },
      'mem-17': {
        title: '따뜻한 노란 벽',
        caption: '우리의 표정까지 환하게 비춰 준 포근한 배경색.',
        story: '새롭게 들르는 곳마다 추억으로 남길 이유가 하나씩 생기는 것 같아요.',
        dateLabel: '오후 산책',
      },
      'mem-18': {
        title: '해 질 녘 카페 구석',
        caption: '긴 하루를 보낸 뒤 노을 무렵에 남긴 편안한 포즈.',
        story: '잠시 앉아 이야기를 나누는 것만으로도 다시 기운이 솟아요.',
        dateLabel: '따뜻한 노을',
      },
      'mem-19': {
        title: '초록 나무 그늘 아래',
        caption: '시원한 숲빛과 늘 함께하는 우리의 브이 포즈.',
        story: '마음까지 가벼워지고 기분 좋았던 여유로운 야외 산책 순간이에요.',
        dateLabel: '그늘진 낮',
      },
      'mem-20': {
        title: '줄무늬 거울 속 우리',
        caption: '개성 있는 거울 앞에서 맞춘 와인색 셔츠 커플 포즈.',
        story: '새로운 장소에서 예쁜 거울을 만나면 절대 그냥 지나치지 않죠.',
        dateLabel: '최애 거울',
      },
      'mem-21': {
        title: '푸른 조명의 볼록 거울',
        caption: '플라자 암바루크모에서 발견한 독특한 푸른빛 거울 컷.',
        story: '볼록 거울은 평범한 포즈도 훨씬 귀엽고 특별하게 만들어 줘요.',
        dateLabel: '도심 나들이',
      },
      'mem-22': {
        title: '작은 포토부스 인화지',
        caption: '언제든 꺼내 볼 수 있는 소중한 네 컷 추억.',
        story: '작은 인화지를 다시 보면 부스 안에서 터졌던 웃음이 생생하게 돌아와요.',
        dateLabel: '포토부스',
      },
      'mem-23': {
        title: '야외 하이앵글 셀카',
        caption: '위에서 내려다봐도 여전히 따뜻한 두 사람의 미소.',
        story: '복잡한 계획 없이 바깥 공기를 즐기며 남긴 소박한 한 컷이에요.',
        dateLabel: '산뜻한 낮',
      },
      'mem-24': {
        title: '이야기 가득한 식탁',
        caption: '든든하게 에너지를 채워 준 따뜻한 그릇과 시원한 음료.',
        story: '처음부터 끝까지 즐거운 이야기가 함께하면 밥이 더 맛있어져요.',
        dateLabel: '함께 식사',
      },
      'mem-25': {
        title: '아이스 커피 두 잔',
        caption: '오후의 수다를 더 달콤하게 해 준 포어 커피.',
        story: '시원한 커피 두 잔이면 수많은 계획과 편한 이야기가 끊이지 않아요.',
        dateLabel: '커피 타임',
      },
      'mem-26': {
        title: '산 너머 황금빛 노을',
        caption: '능선 뒤로 해가 부드럽게 저물던 따뜻한 실루엣.',
        story: '새로운 스무 살을 시작하며 오래 간직하고 싶은 고요한 노을이에요.',
        dateLabel: '황금 노을',
      },
      'mem-27': {
        title: '빨간 벽 앞 전신 거울',
        caption: '스쿠터 옆에서 머리부터 발끝까지 담아 낸 기록.',
        story: '이동 중 잠깐 멈춘 순간마저 앨범에 담고 싶을 만큼 즐거웠어요.',
        dateLabel: '길 위에서',
      },
      'mem-28': {
        title: '따뜻하게 기댄 어깨',
        caption: '시간이 천천히 흐르길 바라듯 가까이 기댄 고요한 순간.',
        story: '잠시 멈춰 나란히 미소 지을 때마다 포근한 안도감이 들어요.',
        dateLabel: '달콤한 순간',
      },
      'mem-29': {
        title: '검은 옷과 환한 웃음',
        caption: '단순한 한 장에 담긴 가장 솔직하고 밝은 두 미소.',
        story: '앞으로 다가올 모든 해에도 이런 진심 어린 웃음을 기억하고 싶어요.',
        dateLabel: '환한 웃음',
      },
      'mem-30': {
        title: '밤바람과 재킷',
        caption: '늦은 밤 바깥에서도 따뜻하게 이어졌던 이야기들.',
        story: '쌀쌀한 밤공기도 둘의 다정한 대화 앞에서는 전혀 춥지 않았어요.',
        dateLabel: '선선한 밤',
      },
      'mem-31': {
        title: '노트북 두 대와 커피',
        caption: '벤토 커피에서 함께 집중했던 기분 좋은 작업 시간.',
        story: '과제와 계획도 나란히 앉아 함께하면 훨씬 가볍게 느껴져요.',
        dateLabel: '카페 공부',
      },
      'mem-32': {
        title: '옥상에서 본 도시 야경',
        caption: '고요하게 반짝이던 밤거리 불빛을 내려다본 순간.',
        story: '위에서 야경을 보며 나눈 편한 이야기가 하루를 달콤하게 닫아 줬어요.',
        dateLabel: '도시의 밤',
      },
      'mem-33': {
        title: '파란 가디건의 밤',
        caption: '조용히 하루를 마무리하기 전 남긴 부드러운 미소.',
        story: '소소한 만남마다 나중에 꼭 다시 그리워지는 예쁜 기억이 남아요.',
        dateLabel: '포근한 밤',
      },
      'mem-34': {
        title: '상큼한 음료 두 잔',
        caption: '시원한 노란 음료 앞에서 함께 지은 브이 포즈.',
        story: '하루 중간에 마시는 작은 음료 하나가 기분을 단숨에 좋게 해 줘요.',
        dateLabel: '달콤한 간식',
      },
      'mem-35': {
        title: '대리석 테이블 점심',
        caption: '시원한 아이스티와 함께 든든히 즐긴 크리스피 치킨.',
        story: '메뉴가 고민될 때마다 언제나 실패 없는 우리의 단골 선택이에요.',
        dateLabel: '점심 식사',
      },
      'mem-36': {
        title: '귀여운 쿠리스피 거울',
        caption: '단골 식당 스티커 앞에서 밝게 남긴 거울 포즈.',
        story: '주문을 기다리는 짧은 시간에도 늘 사진 찍기 좋은 귀여운 구석이 있어요.',
        dateLabel: '발랄한 포즈',
      },
      'mem-37': {
        title: '함께 지은 장난 윙크',
        caption: '체크 셔츠와 언제 봐도 질리지 않는 장난스러운 미소.',
        story: '이런 생동감 넘치는 표정이 앨범을 기분 좋은 에너지로 채워 줘요.',
        dateLabel: '명랑함',
      },
      'mem-38': {
        title: '밤거리 볼록 거울',
        caption: '조용한 밤 골목 모퉁이에서 만난 붉은 거울 반사 컷.',
        story: '길을 지나다 거울 앞에서 잠시 멈추면 가장 독특한 추억이 남아요.',
        dateLabel: '특별한 컷',
      },
      'mem-39': {
        title: '식당에서의 유쾌한 포즈',
        caption: '눈을 꼭 감고 손을 올린 채 웃음 가득 남긴 한 장.',
        story: '언제나 완벽하게 예쁘지 않아도 다시 보면 기분 좋아지는 사진이 좋아요.',
        dateLabel: '유쾌한 순간',
      },
      'mem-40': {
        title: '달콤한 소프트 아이스크림',
        caption: '언제 먹어도 기분을 부드럽게 녹여 주는 소소한 디저트.',
        story: '집에 가기 전 잠깐 함께 먹는 아이스크림 시간이 늘 따뜻해요.',
        dateLabel: '달콤한 후식',
      },
      'mem-41': {
        title: '쿠리스피 치킨 한 상',
        caption: '시원한 아이스티 두 잔과 따뜻한 식사 세팅.',
        story: '배도 마음도 든든하게 채워 주고 오후의 수다까지 함께해 준 곳이에요.',
        dateLabel: '맛있는 식사',
      },
      'mem-42': {
        title: '캠퍼스 복도의 멈춤',
        caption: '바쁜 일정 사이 잠깐 멈춰 함께 남긴 한 컷.',
        story: '짧은 만남이라도 바쁜 하루 속에서는 오래 간직할 만큼 소중해요.',
        dateLabel: '일상 기록',
      },
      'mem-43': {
        title: '기다림도 즐거운 시간',
        caption: '다정한 미소 덕분에 금세 지나갔던 기다림의 순간.',
        story: '평범한 기다림조차 예쁜 추억 사진으로 바뀔 수 있답니다.',
        dateLabel: '기다림',
      },
      'mem-44': {
        title: '오후의 크리스피 치킨',
        caption: '해 질 녘 따뜻한 이야기로 채워진 소박한 식탁.',
        story: '함께 밥을 먹으며 나누는 가벼운 대화가 하루의 최고의 마무리에요.',
        dateLabel: '저녁 식사',
      },
      'mem-45': {
        title: '와인 셔츠 거울 셀카',
        caption: '따뜻함으로 앨범을 마무리하는 달콤한 마지막 사진.',
        story: `${r}의 스무 살에도 더 많은 거울 사진과 예쁜 여행이 이어지길 바라요.`,
        dateLabel: '특별',
      },
    };
  }

  return {
    'mem-1': {
      title: '温柔笑容与俏皮眨眼',
      caption: '轻轻靠在一起的简单瞬间总是让人倍感温暖与开心。',
      story: '并肩坐着笑着自拍的平凡时刻反而最难忘。连身后的小雪人也像在跟着一起眨眼庆祝这快乐的一天。',
      dateLabel: '甜蜜回忆',
    },
    'mem-2': {
      title: '让人安心的牵手',
      caption: '不需要太多言语只要彼此握紧双手就已经足够温暖。',
      story: '在忙碌的日子里只要双手相牵心底就会安静下来。简单却温柔地提醒着彼此我们从未独自前行。',
      dateLabel: '暖意',
    },
    'mem-3': {
      title: '两杯抹茶波霸',
      caption: '两杯香甜的抹茶与默契的比耶手势每次看到都忍不住微笑。',
      story: '最开心的记忆往往源自临时起意的小约定。坐在一起慢慢喝着喜欢的饮料聊到忘记时间。',
      dateLabel: '开心时刻',
    },
    'mem-4': {
      title: '我们的镜子合照',
      caption: '随手一拍的镜子合照刚好定格下最自然真实的可爱模样。',
      story: '每次看都特别喜欢因为这份轻松与默契藏不住。愿未来还有更多镜子与新风景等着我们一起记录。',
      dateLabel: '最爱瞬间',
    },
    'mem-5': {
      title: '夜晚的欢笑故事',
      caption: '一天结束时的俏皮合照总是让人回想起满满的暖意。',
      story: `无论白天多么疲惫夜晚的轻松聊天总会以笑容收尾。二十岁生日快乐 ${r}。愿你的明朗永远闪耀。`,
      dateLabel: '温柔夜晚',
    },
    'mem-6': {
      title: '近距离的小默契',
      caption: '暖色木屋顶下戴着眼镜的俏皮同框。',
      story: '有时候不刻意摆拍的近照反而最能真实留住彼此的亲近与温柔。',
      dateLabel: '亲密时刻',
    },
    'mem-7': {
      title: '镜子里的四格表情',
      caption: '从羞涩微笑到古灵精怪的一整张可爱拼图。',
      story: '四个小格子里把我们轻松好玩的一面完整装进同一帧画面。',
      dateLabel: '趣味四格',
    },
    'mem-8': {
      title: '蓝天与翠绿山峦',
      caption: '晴空下舒展开来的大片绿色梯田风景。',
      story: '每当看到这样安静的景色总会想起和对的人一起远行有多美好。',
      dateLabel: '宁静自然',
    },
    'mem-9': {
      title: '星光般的夜花园',
      caption: '在温暖的花园灯光下悄悄停下脚步。',
      story: '微凉晚风和轻声笑语让这段简短散步变得格外漫长而温柔。',
      dateLabel: '夜间漫步',
    },
    'mem-10': {
      title: '青山环抱的碧湖',
      caption: '令人眼眸放松的宁静湖泊与层叠山丘。',
      story: '存下这一幅开阔风景当作我们曾并肩走过这段旅程的印记。',
      dateLabel: '旅途风景',
    },
    'mem-11': {
      title: '橙色沙发与两杯冰饮',
      caption: '在舒适的角落里慢下来享用两杯清爽饮料。',
      story: '忙碌日子里在安静咖啡馆里不急不忙地聊聊天就是最好的放松。',
      dateLabel: '悠闲片刻',
    },
    'mem-12': {
      title: '湖畔灿烂午后',
      caption: '轻轻遮住耀眼阳光笑容依然是最亮眼的一道光。',
      story: '午后的炽热阳光丝毫没减我们在宁静湖边合照的好心情。',
      dateLabel: '晴朗午后',
    },
    'mem-13': {
      title: '粉色三角梅花墙',
      caption: '明亮的花色与我们灿烂的笑容相映成趣。',
      story: '散步途中特意停下来留住这片漂亮又生动的花影。',
      dateLabel: '花开时节',
    },
    'mem-14': {
      title: '木屋下的比耶微笑',
      caption: '在温馨的用餐角落里留下轻松自然的笑意。',
      story: '再简单的小店只要充满故事和轻笑声就会显得格外特别。',
      dateLabel: '自在时光',
    },
    'mem-15': {
      title: '静坐湖边看风景',
      caption: '并肩坐在石块上感受微风与平静的湖面。',
      story: '安静坐在一起看着水波轻轻荡漾时并不需要说太多话。',
      dateLabel: '自然记忆',
    },
    'mem-16': {
      title: '比耶与黑框眼镜',
      caption: '充满自在感与真实笑意的近距离抓拍。',
      story: '每次翻到这样自然可爱的瞬间总忍不住跟着笑出来。',
      dateLabel: '自然瞬间',
    },
    'mem-17': {
      title: '温暖的明黄墙角',
      caption: '明亮温暖的背景色把两个人的笑容照得更灿烂。',
      story: '每次路过新角落总能找到一个把它留成回忆的理由。',
      dateLabel: '午后漫步',
    },
    'mem-18': {
      title: '黄昏咖啡角',
      caption: '漫长一天后在日落时分留下的轻松姿态。',
      story: '只要坐下来聊聊心事疲惫就能慢慢被温柔抚平。',
      dateLabel: '温柔傍晚',
    },
    'mem-19': {
      title: '绿荫树下乘凉',
      caption: '清爽的绿意背景与我们最熟悉的比耶手势。',
      story: '一段格外轻盈又让人身心放松的户外散步时光。',
      dateLabel: '林荫午后',
    },
    'mem-20': {
      title: '条纹镜里的默契',
      caption: '酒红色衬衫在独特镜面前的同款穿搭合照。',
      story: '每到一个新地方遇到好看的镜子总不会错过留下合照的机会。',
      dateLabel: '最爱镜拍',
    },
    'mem-21': {
      title: '蓝光凸面镜角落',
      caption: '在购物中心遇到的趣味蓝色光影凸面镜。',
      story: '广角镜面总是能把普通合照变得格外可爱又难忘。',
      dateLabel: '城市漫游',
    },
    'mem-22': {
      title: '小小的拍立得纸条',
      caption: '可以长久珍藏在手心里的可爱合照相纸。',
      story: '每次再看到这些小方格都能瞬间想起当时的开怀大笑。',
      dateLabel: '大头贴',
    },
    'mem-23': {
      title: '户外高角度合影',
      caption: '从上方俯拍依然藏不住同样温暖的笑容。',
      story: '不需要复杂安排只要一起吹吹风拍张照就很开心。',
      dateLabel: '轻松白天',
    },
    'mem-24': {
      title: '满桌热气与故事',
      caption: '两碗暖心美食与清爽饮品悄悄补满能量。',
      story: '只要从头到尾都有有趣的话题相伴每顿饭都会变得更香。',
      dateLabel: '一起吃饭',
    },
    'mem-25': {
      title: '两杯冰美式时光',
      caption: '陪伴午后轻松聊天的 Fore Coffee 冰饮。',
      story: '两杯冰凉饮品就足够陪我们聊完许多计划和日常小事。',
      dateLabel: '咖啡时光',
    },
    'mem-26': {
      title: '山巅金色日落',
      caption: '夕阳缓缓落入地平线时的温柔剪影。',
      story: '希望把这幅最宁静的晚霞好好留作新岁里的温暖记忆。',
      dateLabel: '金色黄昏',
    },
    'mem-27': {
      title: '红墙前的全身镜',
      caption: '停在踏板车旁从头到脚完整定格的一帧。',
      story: '途中短暂歇脚的小瞬间也觉得可爱得值得收进相册。',
      dateLabel: '在路上',
    },
    'mem-28': {
      title: '温暖的靠肩时刻',
      caption: '靠得近近的安静得仿佛希望时间慢下来。',
      story: '每次停下脚步并肩微笑时心底总会涌起踏实的安心感。',
      dateLabel: '甜蜜时刻',
    },
    'mem-29': {
      title: '黑衣下的爽朗笑声',
      caption: '简单画面里定格下最放松灿烂的两张笑脸。',
      story: '这样毫无保留的笑容是我最想在未来的每一年里铭记的模样。',
      dateLabel: '开怀大笑',
    },
    'mem-30': {
      title: '晚风与外套夜晚',
      caption: '夜色里的户外小聚依然充满熟悉又温暖的气息。',
      story: '只要有温暖的聊天相伴夜里的凉风也完全不算什么。',
      dateLabel: '微凉夜晚',
    },
    'mem-31': {
      title: '两台电脑与咖啡',
      caption: '在 Bento Coffee 边喝咖啡边一起认真做事。',
      story: '并肩坐在一起时再繁琐的任务和计划都会感觉轻松许多。',
      dateLabel: '一起自习',
    },
    'mem-32': {
      title: '屋顶俯瞰城市灯火',
      caption: '闪烁而宁静的夜色街道在眼前铺开。',
      story: '站在高处吹风聊天为这一天画上了最温柔的句号。',
      dateLabel: '城市夜景',
    },
    'mem-33': {
      title: '夜晚的蓝色开衫',
      caption: '在夜色温柔落幕前留下的一抹安静微笑。',
      story: '每一次简单的见面都会悄悄留下一段让人想念的小故事。',
      dateLabel: '温暖夜晚',
    },
    'mem-34': {
      title: '两杯清爽鲜黄饮品',
      caption: '举起清爽冷饮时默契的比耶合照。',
      story: '忙碌间隙来一杯小饮料总是能立刻点亮一整天的好心情。',
      dateLabel: '惬意茶歇',
    },
    'mem-35': {
      title: '大理石桌炸鸡午餐',
      caption: '香脆炸鸡配上一杯冰茶是最踏实的美味。',
      story: '每当纠结吃什么的时候这总是让人安心又满足的选择。',
      dateLabel: '丰盛午餐',
    },
    'mem-36': {
      title: '可爱小店贴纸镜拍',
      caption: '在常去餐厅的可爱镜子前留下活泼一笑。',
      story: '哪怕是在等餐的间隙总也能发现一个超适合拍照的小角落。',
      dateLabel: '活泼造型',
    },
    'mem-37': {
      title: '俏皮的同框眨眼',
      caption: '格子衬衫配着百看不厌的可爱笑容。',
      story: '这些自然流露的生动表情让整本相册都充满了快乐能量。',
      dateLabel: '明朗瞬间',
    },
    'mem-38': {
      title: '夜巷里的红色路镜',
      caption: '安静街角凸面镜折射出的独特夜色合影。',
      story: '每次路过街角镜子停下拍一张总能收获最特别的记忆。',
      dateLabel: '独特视角',
    },
    'mem-39': {
      title: '餐厅里的搞怪合照',
      caption: '闭着眼睛双手捧头满是轻松可爱的笑声。',
      story: '照片不一定非要端庄完美越真实开心越值得反复回味。',
      dateLabel: '搞怪一刻',
    },
    'mem-40': {
      title: '两支香甜冰淇淋',
      caption: '简单又甜蜜的小甜点总能让心情柔软下来。',
      story: '回家前一起分着吃冰淇淋的短短时光总是格外温暖。',
      dateLabel: '甜蜜甜点',
    },
    'mem-41': {
      title: '炸鸡与冰茶组合',
      caption: '两杯冰茶搭配丰盛热餐摆满整张桌子。',
      story: '既能填饱肚子又能陪我们聊遍整个傍晚的宝藏小店。',
      dateLabel: '满足一餐',
    },
    'mem-42': {
      title: '校园走廊的小停留',
      caption: '在忙碌间隙短暂停下脚步留住一张同框。',
      story: '即使只是匆忙一见也总是珍贵得让人舍不得错过记录。',
      dateLabel: '日常片段',
    },
    'mem-43': {
      title: '等待也不会无聊',
      caption: '有温柔微笑相伴连等待的时间也变得飞快。',
      story: '再平凡的等待时刻也能变成一张甜美动人的纪念照。',
      dateLabel: '安静等待',
    },
    'mem-44': {
      title: '傍晚的炸鸡小聚',
      caption: '简单的餐桌盛满了日落前最温暖的聊天。',
      story: '一边吃饭一边轻松闲聊永远是忙碌日子最好的收尾。',
      dateLabel: '温暖晚餐',
    },
    'mem-45': {
      title: '酒红衬衫镜面收尾',
      caption: '用一张充满暖意的镜面合照为相册温柔收笔。',
      story: `愿 ${r} 在二十岁的新旅程里依然收获更多镜面合照与美好风景。`,
      dateLabel: '特别',
    },
  };
}

export function buildQuizTranslations(
  lang: ForeignLang,
  r: string,
): Record<string, QuizTranslationFields> {
  if (lang === 'en') {
    return {
      'q-1': {
        question: 'Which special date always arrives right alongside the turning of the New Year?',
        options: [`January 1 · ${r}'s birthday`, 'February 14', 'December 31', 'August 17'],
        rightFeedback: 'Exactly right. While the world counts down to a new year I have an even lovelier reason to celebrate you.',
        wrongFeedback: 'Of course it is January 1 a date that always feels warm because it brought you into the world.',
      },
      'q-2': {
        question: `Which milestone birthday is ${r} celebrating on January 1 2027?`,
        options: ['18th birthday', '19th birthday', '20th birthday', '21st birthday'],
        rightFeedback: 'Perfect answer. Welcome to twenty. May this chapter become one of the happiest of your life.',
        wrongFeedback: 'Counting gently from January 1 2007 to January 1 2027 makes twenty unforgettable years.',
      },
      'q-3': {
        question: 'Which simple moment softens the heart most gently after a long tiring day?',
        options: ['Listening to a favorite song while resting peacefully', 'Being stuck in endless evening traffic', 'Sudden deadlines right before sleep', 'A phone battery dying unexpectedly'],
        rightFeedback: 'Wholeheartedly agreed. That is why a soothing playlist waits in the corner whenever you visit this page.',
        wrongFeedback: 'That sounds even more exhausting. Let us choose the soothing song and gentle rest instead.',
      },
      'q-4': {
        question: 'In one of our early album photos what sweet drink were we enjoying together?',
        options: ['Sweet matcha boba', 'Hot carrot juice', 'Bitter black coffee', 'Young coconut water'],
        rightFeedback: 'Spot on. Two cups of sweet matcha boba and our signature peace signs.',
        wrongFeedback: 'Think back to the Mixue snapshot. It was two sweet matcha boba cups.',
      },
      'q-5': {
        question: 'Which peaceful nature view appears inside our album journey?',
        options: ['Lakeshore and green mountains', 'Underground parking deck', 'Rush-hour traffic lights', 'Crowded market hallway'],
        rightFeedback: 'Exactly right. The lake breeze and blue mountain skies are unforgettable.',
        wrongFeedback: 'Definitely the calm lakeshore and lush green mountains.',
      },
      'q-6': {
        question: 'Which cafe kept us company alongside two laptops during a productive hangout?',
        options: ['Bento Coffee', 'Harbor pier stall', 'Old train station', 'School library'],
        rightFeedback: 'Great memory. Working side by side at Bento Coffee always felt much lighter.',
        wrongFeedback: 'Check the album photo. That cozy study hangout happened at Bento Coffee.',
      },
      'q-7': {
        question: 'What rare moment did we capture perched on rocks facing the mountains?',
        options: ['A golden sunset silhouette', 'Hailstorm downtown', 'Midday fireworks show', 'Mountain bike race'],
        rightFeedback: 'Right on. That golden sunset silhouette is one of the calmest shots in the album.',
        wrongFeedback: 'Peek at the Special category in the album. It was our golden sunset silhouette.',
      },
      'q-8': {
        question: 'Which go-to pose shows up most often in our mirror photos?',
        options: ['Relaxed smile and peace sign', 'Running away from the camera', 'Hiding behind a helmet', 'Standing stiffly at attention'],
        rightFeedback: 'You got it. An easy smile and peace sign always capture the fun of the moment.',
        wrongFeedback: 'Almost. Our favorite mirror pose is always an easy smile with a peace sign.',
      },
      'q-9': {
        question: 'What simple sweet dessert did we share in the album?',
        options: ['Two soft-serve ice creams', 'Extra-spicy fruit salad', 'Giant savory crackers', 'Plain white bread'],
        rightFeedback: 'Perfect. Two soft-serve cones before heading home always make the heart sweet.',
        wrongFeedback: 'Hehe check the album. It was two sweet soft-serve ice cream cones.',
      },
      'q-10': {
        question: `What sincere wish shines brightest for ${r} turning twenty?`,
        options: ['Always healthy calm and happy', 'Forgetting to rest when busy', 'Oversleeping before every exam', 'Running out of great songs'],
        rightFeedback: `Amen. May every good wish walk closely beside ${r} throughout this 20th year.`,
        wrongFeedback: `Of course the sincerest wish is for ${r} to always stay healthy calm and happy.`,
      },
    };
  }

  if (lang === 'ko') {
    return {
      'q-1': {
        question: '새해가 열리는 순간과 언제나 함께 찾아오는 특별한 날은 언제일까요?',
        options: [`1월 1일 · ${r}의 생일`, '2월 14일', '12월 31일', '8월 17일'],
        rightFeedback: '정확해요! 온 세상이 새해를 축하할 때 나는 더 아름다운 이유 바로 당신을 축하해요.',
        wrongFeedback: '당연히 1월 1일이죠. 당신이 태어난 덕분에 늘 따뜻하게 느껴지는 날이에요.',
      },
      'q-2': {
        question: `2027년 1월 1일 ${r}은(는) 몇 번째 생일을 맞이하나요?`,
        options: ['18번째 생일', '19번째 생일', '20번째 생일', '21번째 생일'],
        rightFeedback: '맞아요! 찬란한 스무 살을 맞이한 걸 축하해요. 가장 행복한 한 해가 되길 바라요.',
        wrongFeedback: '2007년 1월 1일부터 2027년 1월 1일까지 꼭 20번째 생일이에요.',
      },
      'q-3': {
        question: '길고 지친 하루 끝에 마음을 가장 부드럽게 달래 주는 순간은 무엇일까요?',
        options: ['좋아하는 노래를 들으며 편안히 쉬기', '끝없는 저녁 정체에 갇히기', '잠들기 직전 갑자기 생긴 과제', '길에서 꺼져 버린 휴대폰'],
        rightFeedback: '정말 공감해요. 그래서 이 페이지 구석에 늘 잔잔한 플레이리스트를 담아 두었어요.',
        wrongFeedback: '그건 더 지칠 것 같아요. 부드러운 노래와 포근한 휴식을 골라 볼까요?',
      },
      'q-4': {
        question: '앨범 초반 사진에서 우리가 함께 마시던 달콤한 음료는 무엇이었나요?',
        options: ['달콤한 말차 보바', '따뜻한 당근 주스', '쓴 블랙커피', '어린 코코넛 워터'],
        rightFeedback: '정확해요! 말차 보바 두 잔과 우리의 시그니처 브이 포즈였죠.',
        wrongFeedback: '믹쉐 사진을 떠올려 보세요. 달콤한 말차 보바 두 잔이었어요.',
      },
      'q-5': {
        question: '우리 앨범 여정 속 마음을 가장 편안하게 해 주는 자연 풍경은 어디인가요?',
        options: ['호숫가와 푸른 산', '지하 주차장', '퇴근길 신호등', '붐비는 시장 복도'],
        rightFeedback: '맞아요! 호숫가 바람과 푸른 산 하늘은 언제나 잊을 수 없죠.',
        wrongFeedback: '역시 시원하고 고요한 호숫가와 푸른 산 풍경이에요.',
      },
      'q-6': {
        question: '노트북 두 대와 함께 집중 시간을 보냈던 카페는 어디였나요?',
        options: ['벤토 커피', '항구 부두 노점', '오래된 기차역', '학교 도서관'],
        rightFeedback: '기억력 최고! 벤토 커피에서 나란히 작업하니 훨씬 가볍게 느껴졌죠.',
        wrongFeedback: '앨범 속 사진을 다시 보세요. 노트북 두 대가 함께한 곳은 벤토 커피였어요.',
      },
      'q-7': {
        question: '산맥을 마주한 바위 위에서 담아 낸 귀한 순간은 무엇인가요?',
        options: ['황금빛 노을 실루엣', '도심 우박 소나기', '한낮의 불꽃놀이', '산악자전거 대회'],
        rightFeedback: '맞아요! 황금빛 노을 실루엣은 앨범에서 가장 평온한 사진 중 하나예요.',
        wrongFeedback: '앨범의 특별 카테고리를 확인해 보세요. 바로 황금빛 노을 실루엣이에요.',
      },
      'q-8': {
        question: '우리 거울 셀카에 가장 자주 등장하는 대표 포즈는 무엇인가요?',
        options: ['편안한 미소와 브이 포즈', '카메라 등지고 달리기', '헬멧으로 얼굴 가리기', '딱딱하게 차렷하기'],
        rightFeedback: '정답이에요! 자연스러운 미소와 브이 포즈가 늘 즐거움을 담아내죠.',
        wrongFeedback: '아쉬워요! 우리 최애 거울 포즈는 편안한 미소와 브이 포즈예요.',
      },
      'q-9': {
        question: '앨범 속에서 함께 나눠 먹은 소소한 달콤 디저트는 무엇인가요?',
        options: ['소프트 아이스크림 두 개', '아주 매운 과일 샐러드', '대왕 짭짤 크래커', '맨 식빵'],
        rightFeedback: '완벽해요! 집에 가기 전 나눠 먹은 아이스크림 두 개가 마음까지 달콤하게 해 줬죠.',
        wrongFeedback: '헤헤 앨범을 보면 달콤한 소프트 아이스크림 두 콘이 담겨 있어요.',
      },
      'q-10': {
        question: `스무 살을 맞이한 ${r}에게 가장 진심 어린 기도는 무엇일까요?`,
        options: ['언제나 건강하고 평온하며 행복하기', '바쁠 때 쉬는 법 잊어버리기', '시험마다 늦잠 자기', '좋은 노래 다 떨어지기'],
        rightFeedback: `아멘! 모든 좋은 기도가 ${r}의 스무 살 걸음마다 함께하기를 바라요.`,
        wrongFeedback: `물론 가장 진심 어린 바람은 ${r}이(가) 늘 건강하고 평온하며 행복한 거예요.`,
      },
    };
  }

  return {
    'q-1': {
      question: '哪一个特别的日子总是伴随着新年的钟声一同到来？',
      options: [`1月1日 · ${r} 的生日`, '2月14日', '12月31日', '8月17日'],
      rightFeedback: '完全正确。当全世界倒数迎接新年时我拥有更美好的理由去庆祝那就是你。',
      wrongFeedback: '当然是1月1日呀正是因为你在这一天到来这个日子才显得如此温暖。',
    },
    'q-2': {
      question: `在2027年1月1日这一天 ${r} 将迎来第几个生日？`,
      options: ['18岁生日', '19岁生日', '20岁生日', '21岁生日'],
      rightFeedback: '答对啦！欢迎来到美好的二十岁愿这一章成为最幸福的时光。',
      wrongFeedback: '从2007年1月1日到2027年1月1日恰好是珍贵的二十年呢。',
    },
    'q-3': {
      question: '在漫长疲惫的一天结束后哪件小事最能温柔抚慰心情？',
      options: ['静静听着喜欢的歌安心休息', '被困在漫长的晚高峰车流', '睡前突然冒出的紧急任务', '手机在半路突然没电'],
      rightFeedback: '深有同感所以我特意在角落准备了温柔歌单陪伴每一次回访。',
      wrongFeedback: '那样只会更累呢我们还是选择轻柔旋律和安心休息吧。',
    },
    'q-4': {
      question: '在相册早期照片里我们一起开心喝着什么甜饮？',
      options: ['香甜抹茶波霸', '热胡萝卜汁', '苦黑咖啡', '嫩椰子水'],
      rightFeedback: '太准了！两杯香甜抹茶波霸和我们默契的比耶手势。',
      wrongFeedback: '再回想一下那张合照哦是两杯香甜的抹茶波霸。',
    },
    'q-5': {
      question: '相册旅途中哪一种自然风景最让人感到宁静舒心？',
      options: ['湖畔与青翠群山', '地下停车场', '晚高峰红绿灯', '拥挤的集市通道'],
      rightFeedback: '完全正确！湖畔微风和碧蓝山空总是让人难忘。',
      wrongFeedback: '当然是清爽宁静的湖畔与青翠群山啦。',
    },
    'q-6': {
      question: '哪一家咖啡馆曾陪着我们和两台笔记本一起度过充实时光？',
      options: ['Bento Coffee', '码头路边摊', '老火车站', '学校图书馆'],
      rightFeedback: '记忆满分！在 Bento Coffee 并肩做事总是感觉轻松不少。',
      wrongFeedback: '翻看相册照片就能看到那次安静自习是在 Bento Coffee。',
    },
    'q-7': {
      question: '我们在面向群山的岩石上记录了哪一个难得的时刻？',
      options: ['金色日落剪影', '市中心下冰雹', '正午烟花秀', '山地自行车赛'],
      rightFeedback: '答对了！那张金色日落剪影是相册里最宁静的画面之一。',
      wrongFeedback: '看看相册的特别分类吧那是温柔的金色日落剪影。',
    },
    'q-8': {
      question: '在我们的镜面合照里最常出现的招牌动作是什么？',
      options: ['放松微笑和比耶手势', '背对镜头跑开', '用头盔挡住脸', '笔直立正站好'],
      rightFeedback: '没错！轻松微笑配着比耶手势总能记录下最快乐的心情。',
      wrongFeedback: '差一点哦我们最爱的镜拍动作就是放松微笑和比耶。',
    },
    'q-9': {
      question: '相册里我们一起分享的简单甜蜜小点心是什么？',
      options: ['两支软冰淇淋', '特辣水果沙拉', '超大脆饼', '白吐司面包'],
      rightFeedback: '刚刚好！回家前两支香甜软冰淇淋总能让心里跟着甜起来。',
      wrongFeedback: '嘻嘻相册里有两支超甜的软冰淇淋甜筒哦。',
    },
    'q-10': {
      question: `迈入二十岁时送给 ${r} 最真诚的祝愿是什么？`,
      options: ['始终健康平静又快乐', '忙碌时忘记休息', '每次考试都睡过头', '再也找不到好听的歌'],
      rightFeedback: `愿所有美好祈愿都一路陪伴 ${r} 度过闪耀的二十岁。`,
      wrongFeedback: `最真诚的祝福当然是希望 ${r} 永远健康平静又快乐呀。`,
    },
  };
}
