// 평가자용 시작 화면. 서비스 기능 화면이 아니다.
import { useApp } from '../app.ts';
import { EXTRAS, TOURS } from '../tour.ts';
import { Button } from '../components/ui.tsx';

export default function Tour() {
  const { set, go } = useApp();
  return (
    <main className="tour">
      <div className="stack tight">
        <p className="cap">평가자용 시작 화면</p>
        <h1>모아모아 프로토타입</h1>
        <p className="sub">서로 다른 조건을 가진 친구들이 함께 식당을 결정하고 예약하는 경험을 체험해 보세요.</p>
      </div>
      {TOURS.map((t) => (
        <section className="card" key={t.id}>
          <p className="cap">시나리오 {t.id}</p>
          <h2 className="title-lg">{t.title}</h2>
          <p className="sub">{t.text}</p>
          <Button size="lg" look={t.id === 1 ? 'primary' : 'secondary'}
            onClick={() => { set(() => ({ ...t.start(), tour: t.id, run: Date.now() })); go(t.route); }}>{t.cta}</Button>
        </section>
      ))}
      <section className="stack tight">
        <h2 className="title-lg">그 밖의 예외 상태</h2>
        {EXTRAS.map((x) => (
          <Button key={x.title} size="lg" look="outline" onClick={() => { set(() => ({ ...x.start(), run: Date.now() })); go(x.route); }}>{x.title}</Button>
        ))}
        <p className="cap">예약 요청 실패·결과 불명은 '예약하기'를 눌러야 나타나요.</p>
      </section>
      <ul className="cap">
        <li>시연용 프로토타입이에요. 식당·구성원·예약 정보는 모두 가상이에요.</li>
        <li>실제 예약, 결제, 메시지 전송은 일어나지 않아요.</li>
        <li>다른 구성원의 응답은 상단 안내의 버튼으로 불러오는 시연용 데이터예요.</li>
      </ul>
    </main>
  );
}
