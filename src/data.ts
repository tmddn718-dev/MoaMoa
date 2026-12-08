// 모든 값은 과제 시연용 가상 데이터다 (PRD 4.4, 13).
export const TIMES = ['18:30', '19:00', '19:30', '20:00'];

export const MEMBERS = [
  { id: 'sw', name: '민호' },
  { id: 'mj', name: '민지' },
  { id: 'hw', name: '현우' },
  { id: 'js', name: '지수' },
  { id: 'sy', name: '서연' },
];
export const HOST = 'sw';

export type Restaurant = {
  id: string; name: string; category: string; area: string; address: string; parking: string; /* 주차 안내. 빈 값 = 불가 */
  priceMin: number; priceMax: number; privateRoom: boolean;
  mood: '조용한' | '캐주얼'; menu: [string, number][]; photo?: string; times: string[]; travel: Record<string, number>;
};

export const RESTAURANTS: Restaurant[] = [
  { id: 'a', name: '온담 한식당', category: '한식', area: '을지로', address: '서울 중구 을지로14길 21, 2층',
    priceMin: 25000, priceMax: 29000, parking: '건물 지하 주차장 · 2시간 무료', privateRoom: true, mood: '조용한', photo: 'photos/a.jpg', menu: [['한상 정식', 27000], ['보리굴비 정식', 29000], ['비빔밥 상차림', 25000]],
    times: ['18:30', '19:00', '19:30', '20:00'], travel: { sw: 30, mj: 25, hw: 32, js: 18, sy: 42 } },
  { id: 'b', name: '모락 다이닝', category: '이탈리안', area: '종로', address: '서울 종로구 율곡로10길 17, 1층',
    priceMin: 32000, priceMax: 35000, parking: '', privateRoom: false, mood: '조용한', photo: 'photos/b.jpg', menu: [['파스타 코스', 32000], ['리소토 코스', 35000]],
    times: ['19:00', '20:00'], travel: { sw: 35, mj: 20, hw: 30, js: 15, sy: 28 } },
  { id: 'c', name: '소담 키친', category: '일식', area: '성수', address: '서울 성동구 연무장길 41, 1층',
    priceMin: 22000, priceMax: 25000, parking: '매장 앞 4대 · 식사 중 무료', privateRoom: false, mood: '캐주얼', photo: 'photos/c.jpg', menu: [['덮밥 세트', 22000], ['모둠 초밥', 25000]],
    times: ['19:30', '20:00'], travel: { sw: 35, mj: 58, hw: 20, js: 40, sy: 15 } },
];
export const restaurant = (id: string) => RESTAURANTS.find((r) => r.id === id)!;
