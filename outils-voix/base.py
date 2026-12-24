import sherpa_onnx as s, numpy as np, onnxruntime as ort, librosa, re, unicodedata, glob
D="sherpa-onnx-supertonic-3-tts-int8-2026-05-11/"
tts=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(D+"duration_predictor.int8.onnx",D+"text_encoder.int8.onnx",D+"vector_estimator.int8.onnx",D+"vocoder.int8.onnx",D+"tts.json",D+"unicode_indexer.bin",D+"voice.bin"),num_threads=1)))
SR=tts.sample_rate
def dire(txt,sid,lang,speed=1.0,steps=16,seed=None):
    g=s.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.silence_scale=1.0
    ex={"lang":lang}
    if seed is not None: ex["seed"]=str(seed)
    g.extra=ex
    return np.array(tts.generate(txt,g).samples,dtype=np.float32)
mos_s=ort.InferenceSession("sig_bak_ovr.onnx",providers=["CPUExecutionProvider"])
def mos(x,sr):
    y=librosa.resample(x,orig_sr=sr,target_sr=16000) if sr!=16000 else x
    L=int(9.01*16000); y=np.tile(y,int(np.ceil(L/len(y))))[:L].astype(np.float32)
    a=mos_s.run(None,{"input_1":y[None]})[0][0]
    return [float(np.polyval(p,v)) for p,v in zip([[-0.08397278,1.22083953,0.0052439],[-0.13166888,1.60915514,-0.39604546],[-0.06766283,1.11546468,0.04602535]],a)]
_r={}
def asr(x,sr,lang):
    if lang not in _r:
        W="sherpa-onnx-whisper-small/small-"
        _r[lang]=s.OfflineRecognizer.from_whisper(encoder=W+"encoder.int8.onnx",decoder=W+"decoder.int8.onnx",tokens=W+"tokens.txt",language=lang,num_threads=1)
    st=_r[lang].create_stream(); st.accept_waveform(sr,x); _r[lang].decode_stream(st); return st.result.text.strip()
