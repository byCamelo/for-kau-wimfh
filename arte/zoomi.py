import sys; from lib import sheetview
def z(S,ks,p,e=5,cols=8,crop=None): sheetview([S[k][0][:crop] if crop else S[k][0] for k in ks],p,e,cols=cols)
