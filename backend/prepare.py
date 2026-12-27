"""Fetch public MiniLM weights at build time only. The API also works offline."""
from pathlib import Path
from urllib.request import urlopen
import shutil
from hashlib import sha256

expected = {
    'tokenizer.json': 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0',
    'model_quantized.onnx': 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'
}

folder = Path(__file__).parent / 'model'
folder.mkdir(exist_ok=True)
for name in ('tokenizer.json', 'onnx/model_quantized.onnx'):
    file = folder / Path(name).name
    if file.exists():
        continue
    url = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/' + name
    try:
        with urlopen(url, timeout=45) as src, file.with_suffix('.tmp').open('wb') as dest:
            shutil.copyfileobj(src, dest)
        tmp = file.with_suffix('.tmp')
        if sha256(tmp.read_bytes()).hexdigest() != expected[file.name]:
            tmp.unlink()
            raise OSError('Unexpected model version')
        tmp.replace(file)
    except OSError as error:
        print('Optional MiniLM unavailable. Using TF-IDF.', type(error).__name__)
