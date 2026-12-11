# Colour-calibrate the AI base-colour texture to the artifact photograph in CIE L*a*b*.
# Usage: python3 tools/grade-texture.py <basecolor.jpg> <out.jpg> 0.3 38 1.25
# (chroma kept 30%, target lightness 38, lightness contrast x1.25). See docs/3D_MODEL_ASSESSMENT.md.
import numpy as np, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def to_lab(rgb):
    c=rgb/255.0; c=np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
    M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]],np.float32)
    xyz=c@M.T; xyz/=np.array([0.95047,1.0,1.08883],np.float32)
    f=np.where(xyz>0.008856,np.cbrt(xyz),7.787*xyz+16/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def to_rgb(lab):
    fy=(lab[...,0]+16)/116; fx=fy+lab[...,1]/500; fz=fy-lab[...,2]/200
    f=np.stack([fx,fy,fz],-1); xyz=np.where(f**3>0.008856,f**3,(f-16/116)/7.787)*np.array([0.95047,1.0,1.08883],np.float32)
    M=np.array([[3.2406,-1.5372,-0.4986],[-0.9689,1.8758,0.0415],[0.0557,-0.2040,1.0570]],np.float32)
    c=xyz@M.T; c=np.clip(c,0,1); c=np.where(c<=0.0031308,12.92*c,1.055*c**(1/2.4)-0.055)
    return (c*255+0.5).astype(np.uint8)
ph=np.asarray(Image.open('/home/user/Rekh_WebAR/assets/images/Vishnu_Artifact.png').convert('RGB'),np.float32)
h,w,_=ph.shape; stone=ph[int(h*.12):int(h*.85),int(w*.22):int(w*.78)].reshape(-1,3)
pl=to_lab(stone); pm,ps=pl.mean(0),pl.std(0); print('photo Lab mean',pm.round(1),'std',ps.round(1))
src=np.asarray(Image.open(sys.argv[1]).convert('RGB'),np.float32)
lab=to_lab(src); flat=lab.reshape(-1,3); tm,ts=flat.mean(0),flat.std(0); print('tex Lab mean',tm.round(1),'std',ts.round(1))
out=np.empty_like(lab)
# Lightness: match photo mean/std, keep every local variation (rank-preserving linear map)
LM=float(sys.argv[4]) if len(sys.argv)>4 else pm[0]; LS=float(sys.argv[5]) if len(sys.argv)>5 else ps[0]/ts[0]
out[...,0]=(lab[...,0]-tm[0])*LS+LM
# Chroma: pull the patchwork hues (orange patches, blue wall patches) towards the photo's stone colour,
# keeping a fraction of the original variation so the surface is not flat.
k=float(sys.argv[3]) if len(sys.argv)>3 else 0.3
for i in (1,2): out[...,i]=(lab[...,i]-tm[i])*k+pm[i]
res=to_rgb(out); print('result rgb mean',res.reshape(-1,3).mean(0).round(1))
Image.fromarray(res).save(sys.argv[2],quality=92)
