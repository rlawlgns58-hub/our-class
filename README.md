# 우리 반 유치원
아이가 선생님이 되어 목소리로 반 친구들을 부르고 시키는 3D 가상 유치원. 계획은 PLAN.md, 규칙은 CLAUDE.md.

- `npm install`, `npm run dev`: 크롬에서 열림. `friends.local.json`이 있으면 그 명단을 읽는다
- `npm test`: 말 알아듣기 시험
- `npm run build`: `dist/`에 배포용 파일을 만든다. 이름은 들어가지 않는다
- `?debug`: 글자로 명령하고 돌발상황을 바로 일으키는 칸
- `tools/pages.sh`: 태블릿에서 여는 주소(GitHub Pages, `gh-pages` 가지)를 새 판으로 바꾼다. 친구 이름은 올라가지 않으니 태블릿에서 명단을 한 번 불러오거나 부모 설정에 적는다
