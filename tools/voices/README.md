# 아이 목소리 만들기
`src/voice/lines.ts`의 말을 바꾸거나 더하면 그 말은 브라우저 음성으로 나온다. 아이 목소리로 바꾸려면 다시 만든다.

1. 파이썬 3.12에 `qwen-tts`, `librosa`, `resemblyzer`, `setuptools<80`을 깔고, `Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign`은 `design/`에, `openai/whisper-large-v3-turbo`는 `whisper/`에 받는다. 작업 폴더는 `/tmp/tts`.
2. `node dump.mts`: 말 목록을 만든다.
3. `python gen.py 0`, `python pick.py`: 만들고 채점한다(받아 적은 글자가 대본과 같은지, 목소리 높이, 길이). `gen.py 1`, `2`…로 떨어진 것만 다시 만든다.
4. `python build.py`: 가장 잘 나온 것을 골라 `src/voice/clips/`에 넣는다.

그래픽 카드 없이 CPU 4개로 전부 만드는 데 한 시간 반쯤 걸린다. 친구 이름은 넣지 않는다.
