import unittest,tempfile
from pathlib import Path
from PIL import Image
from compositor import Asset, render_subjects, subject_layer
class SubjectTests(unittest.TestCase):
    def test_transparent_exterior_and_preserved_subject(self):
        im=Image.new("RGB",(100,100),(10,50,100))
        layer=subject_layer(im,[(.2,.2),(.8,.2),(.8,.8),(.2,.8)],100,.01)
        self.assertEqual(layer.getpixel((50,50)),(10,50,100,255))
        self.assertEqual(layer.getpixel((0,0))[3],0)
    def test_placement_and_authorization(self):
        with tempfile.TemporaryDirectory() as d:
            assets={}
            for name,color in [("base","red"),("subject","blue")]:
                p=Path(d)/(name+".png")
                Image.new("RGB",(100,100),color).save(p)
                assets[name]=Asset(name,p,"blend-approved","test:"+name,"first-party")
            plan=[{"id":"base"},{"id":"subject","box":[25,25,50],"polygon":[(0,0),(1,0),(1,1),(0,1)],"feather":0}]
            im,meta=render_subjects(assets,plan,(100,100))
            self.assertEqual(im.getpixel((10,10)),(255,0,0))
            self.assertEqual(im.getpixel((50,50)),(0,0,255))
            self.assertEqual(meta["renderer"],"0.2")
            p=assets["subject"].path
            assets["subject"]=Asset("subject",p,"blend-approved","test","catalog")
            with self.assertRaises(ValueError): render_subjects(assets,plan,(100,100))
    def test_fade(self):
        im=Image.new("RGB",(100,100),"blue")
        layer=subject_layer(im,[(0,0),(1,0),(1,1),(0,1)],100,0,.25)
        self.assertEqual(layer.getpixel((50,50))[3],255)
        self.assertEqual(layer.getpixel((50,99))[3],0)
if __name__=="__main__": unittest.main()
