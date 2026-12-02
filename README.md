# 탑 라인 상성표

리그 오브 레전드 탑 라인 챔피언 34명의 상성을 정리하고, 우리 팀·상대 팀 조합을 입력하면 탑 챔피언을 추천해 주는 정적 웹사이트입니다.

- `index.html` — 페이지 (상성표 탭 + 밴픽 추천 탭)
- `game.js` — 미니게임 (선택한 챔피언으로 몬스터 사냥, 탑다운 2D)
- `data.js` — 상성 데이터. 각 챔피언의 `counters`만 적으면 "상대하기 쉬운 챔피언"은 자동으로 역계산됩니다.
- 추천 점수
  1. 라인 상성: 상대 탑에게 유리 +4 / 불리 −4 (미정이면 카운터가 적은 무난한 픽 우대)
  2. 우리 팀 조합 보완: 전 챔피언의 이니시·탱킹·사이드·CC(0~3)와 피해 유형을 바탕으로, 팀에 부족한 역할을 채우는 챔피언 가산 (팀원이 많이 정해질수록 비중 증가, 서폿 딜은 낮게 반영)
  3. 상대 조합 대응: 상대 탱커가 많으면 탱커 처리 챔피언 우대 등
- 챔피언 역할 프로필은 `data.js`의 `PROFILE_RAW`에서 수정할 수 있습니다.

## 실행
`index.html`을 브라우저로 열면 됩니다. GitHub Pages(Settings → Pages → Branch: main)로 배포할 수도 있습니다.

> 상성은 일반적인 경향이며 패치·숙련도에 따라 달라질 수 있습니다. Riot Games와 무관한 팬 사이트입니다.

## 로그인 설정 (Google / 이메일)
로그인하면 즐겨찾기와 밴픽 구성이 계정(Firebase)에 저장됩니다. 설정 전에는 로그인 없이 사이트만 동작합니다.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트 생성
2. **Authentication → 로그인 방법**에서 `Google`과 `이메일/비밀번호` 사용 설정
3. **Authentication → 설정 → 승인된 도메인**에 Vercel 도메인 추가 (예: `leagueoflegend-xxxx.vercel.app`)
4. **Firestore Database** 생성 후 **규칙**을 아래로 교체하고 게시
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
       // 미니게임 랭킹: 누구나 읽기, 본인 기록만 쓰기
       match /scores/{uid} {
         allow read: if true;
         allow write: if request.auth != null && request.auth.uid == uid
           && request.resource.data.kills is int && request.resource.data.kills >= 0 && request.resource.data.kills < 5000
           && request.resource.data.name is string && request.resource.data.name.size() >= 2 && request.resource.data.name.size() <= 16
           && request.resource.data.champ is string && request.resource.data.champ.size() <= 20;
       }
     }
   }
   ```
5. **프로젝트 설정 → 내 앱 → 웹 앱 추가**에서 나오는 `firebaseConfig` 값을 `firebase-config.js`의 `window.FIREBASE_CONFIG`에 붙여넣고 푸시
