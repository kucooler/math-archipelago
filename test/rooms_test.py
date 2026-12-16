import unittest
from scripts.home import Rooms


class PairTest(unittest.TestCase):
    def test_pair(self):
        hub=Rooms()
        a=hub.update({'role':0,'join':''})
        code=a['code']
        self.assertEqual(len(code),10)
        self.assertRaises(ValueError,hub.update,{'role':0,'join':code})
        b=hub.update({'role':1,'join':code})
        self.assertNotEqual(a['token'],b['token'])
        self.assertRaises(ValueError,hub.update,{'role':1,'join':code})
        self.assertRaises(ValueError,hub.update,{'token':a['token'],'pose':['x']})
        pose=[324,-520,32,8,3,1]
        hub.update({'token':a['token'],'pose':pose})
        self.assertEqual(hub.update({'token':b['token']}),{'ready':True,'pose':pose})
        hub.update({'token':a['token'],'leave':True})
        self.assertTrue(hub.update({'token':b['token']})['closed'])

    def test_timeout(self):
        hub=Rooms()
        code=hub._exchange({'role':0,'join':''},1)['code']
        self.assertRaises(ValueError,hub._exchange,{'role':1,'join':code},200)


if __name__=='__main__':
    unittest.main()
