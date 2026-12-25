import tempfile, unittest
from pathlib import Path
from PIL import Image
from compositor import Asset, render, region_mask
class RenderTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.assets={}
        for id,color in [("a","red"),("b","blue"),("c","green")]:
            p=Path(self.tmp.name)/(id+".png")
            Image.new("RGB",(120,160),color).save(p)
            self.assets[id]=Asset(id,p,"blend-approved","original-test:"+id,"first-party")
        self.plan=[{"id":"a"},{"id":"b","polygon":[(0,0),(.65,0),(.35,1),(0,1)],"feather":.03}]
    def test_preserves_cores_and_blends_boundary(self):
        image,meta=render(self.assets,self.plan,(120,160))
        self.assertEqual(image.getpixel((5,80)),(0,0,255))
        self.assertEqual(image.getpixel((115,80)),(255,0,0))
        r,g,b=image.getpixel((60,80))
        self.assertTrue(0<r<255 and 0<b<255)
        self.assertEqual(len(meta["sources"]),2)
        self.assertEqual(len(meta["sources"][0]["sha256"]),64)
    def test_deterministic_and_distinct(self):
        a,_=render(self.assets,self.plan,(120,160))
        b,_=render(self.assets,self.plan,(120,160))
        c,_=render(self.assets,[{"id":"c"},self.plan[1]],(120,160))
        self.assertEqual(a.tobytes(),b.tobytes())
        self.assertNotEqual(a.tobytes(),c.tobytes())
    def test_reject_catalog_even_if_claimed_approved(self):
        a=self.assets["a"]
        self.assets["a"]=Asset(a.id,a.path,"blend-approved",a.provenance,"catalog")
        with self.assertRaises(ValueError): render(self.assets,self.plan)
    def test_reject_missing_proof(self):
        a=self.assets["b"]
        self.assets["b"]=Asset(a.id,a.path,"blend-approved","","licensed")
        with self.assertRaises(ValueError): render(self.assets,self.plan)
    def test_bad_mask(self):
        with self.assertRaises(ValueError): region_mask((120,160),[(0,0),(2,0),(0,1)],.02)
if __name__=="__main__": unittest.main()
