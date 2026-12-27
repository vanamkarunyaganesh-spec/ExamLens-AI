from unittest import TestCase
from unittest.mock import patch
from fastapi.testclient import TestClient
import main

client = TestClient(main.app)
class ApiTests(TestCase):
    def test_clusters(self):
        q = ["Explain the sampling theorem", "Define sampling theorem", "Write about cloud storage"]
        data = client.post('/analyze', json={'questions':q}).json()
        a,b,c = data['labels']
        self.assertEqual(a,b)
        self.assertNotEqual(b,c)
        self.assertEqual(data['pairs'][0][:2],[0,1])

    def test_bounds(self):
        for q in [[],[" "],["hi"]*301,["x"*1201]]:
            self.assertEqual(client.post('/analyze',json={'questions':q}).status_code,422)
        self.assertEqual(client.post('/analyze',json={'questions':['Test']}).json()['labels'],[0])

    @patch.object(main, 'key', None)
    def test_no_key(self):
        self.assertEqual(client.post('/answer',json={'question':'What is an FFT?'}).status_code,503)

    @patch.object(main, 'key', 'fake-for-test')
    @patch.object(main.httpx, 'post')
    def test_tutor(self,post):
        post.return_value.json.return_value = {'choices':[{'message':{'content':'Test response'}}]}
        self.assertEqual(client.post('/answer',json={'question':'What is a capacitor?'}).json()['answer'],'Test response')
