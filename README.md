# LichSOMA's Speaker Stage

채팅 화자에 맞춰 캐릭터와 대사창을 무대에 표시합니다.

## 주요 기능

- 채팅에 맞춰 캐릭터의 스탠딩 이미지와 대사를 표시합니다.
- GM이 올린 캐릭터는 왼쪽, 플레이어가 올린 캐릭터는 오른쪽에 배치합니다.
- 백스테이지에서 캐릭터를 관리하고 무대에서 퇴장시킵니다.
- 이름과 대사에 언어별 글꼴을 각각 지정합니다.
- 랜딩 페이지와 함께 사용하면 배경을 확장한 채 장면의 분위기를 바꿀 수 있습니다.

## 설치 조건

| 버전 | Foundry VTT | 필수 모듈 |
|---|---|---|
| 3.1.0 | 13, 14 | Speaker Selector 4.3.0 이상 |

**선택 연동** · Landing Page

## 설치

1. [GitHub 설치용 module.json](https://github.com/LichSOMA/lichsoma-speaker-stage/releases/latest/download/module.json)의 링크 주소를 복사해 Foundry 모듈 설치 화면의 **Manifest URL**에 붙여 넣고 설치하세요.
2. 수동 설치 시에는 [GitHub 배포 ZIP](https://github.com/LichSOMA/lichsoma-speaker-stage/releases/download/3.1.0/lichsoma-speaker-stage.zip)을 풀어 사용자 데이터 폴더에 `Data/modules/lichsoma-speaker-stage/module.json` 경로가 되도록 배치한 뒤 Foundry를 재시작하세요.
3. 월드의 **게임 설정 → 모듈 관리**에서 **LichSOMA's Speaker Stage** 항목을 활성화하세요.

## 시작하기

Speaker Selector에서 화자를 선택하고 채팅을 보내세요. 같은 쪽의 캐릭터는 대화창 하나를 공유합니다. 다른 캐릭터가 말하면 그 캐릭터의 이름과 대사로 바뀝니다.

## 관련 문서

[상세 사용법](docs/GUIDE.md) · [3.1.0 변경 이력](CHANGELOG.md)

## AI 제작 안내

> 이 모듈의 코드 작성, 디버깅 및 테스트에 생성형 AI 도구를 활용했습니다.
>
> GitHub에서 독립적으로 배포하는 비공식 모듈입니다. Foundry Gaming LLC의 공식 제품이 아닙니다.

## 라이선스

자체 제작 코드에는 [MIT 라이선스](LICENSE.md)가 적용됩니다. 외부 자료와 별도 자산의 출처 및 이용 조건은 [제삼자 라이선스 및 배포 고지](THIRD_PARTY_NOTICES.md)를 확인하세요.
