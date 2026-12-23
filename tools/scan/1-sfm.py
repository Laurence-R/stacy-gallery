import pycolmap,sys,shutil,os
o=sys.argv[1];R='/tmp/r/';db=R+o+'.db'
if os.path.exists(db):os.remove(db)
ro=pycolmap.ImageReaderOptions();ro.camera_model='SIMPLE_RADIAL'
fe=pycolmap.FeatureExtractionOptions();fe.num_threads=2;fe.max_image_size=1600;fe.sift.max_num_features=5000
pycolmap.extract_features(db,R+o+'_sel',camera_mode=pycolmap.CameraMode.SINGLE,reader_options=ro,extraction_options=fe,device=pycolmap.Device.cpu)
fm=pycolmap.FeatureMatchingOptions();fm.num_threads=2
so=pycolmap.SequentialPairingOptions();so.overlap=12;so.quadratic_overlap=True
pycolmap.match_sequential(db,matching_options=fm,pairing_options=so,device=pycolmap.Device.cpu)
os.makedirs(R+o+'_m',exist_ok=True)
po=pycolmap.IncrementalPipelineOptions();po.num_threads=2
ms=pycolmap.incremental_mapping(db,R+o+'_sel',R+o+'_m',options=po)
for k,m in ms.items():print(o,k,m.summary())
