# Piscadas: a pálpebra desce de verdade. A pele de cima do olho escorrega sobre ele e os cílios fecham embaixo.
from sorv import *
CILIO=(24,10,18)
def fecha(n,boxes):
    a,ax,ay=S[n]; b=a.copy(); H,W=a.shape[:2]
    for (x0,y0,x1,y1) in boxes:
        h=y1-y0; viz=a[max(0,y0-4):y0+1,x0:x1].reshape(-1,4); viz=viz[(viz[:,3]>0)&(viz[:,0]>=84)&(viz[:,0]<205)][:,:3]
        med=np.median(viz,0) if len(viz)>3 else np.array([128,62,78.])
        for x in range(x0,min(x1,W)):
            canto=x in (x0,x1-1); fim=y1-1-(1 if canto and h>3 else 0)
            for y in range(y0,y1):
                if not b[y,x,3]: continue
                if y<fim: b[y,x,:3]=med*(1.0 if y>y0 else .93)
                elif y==fim: b[y,x,:3]=CILIO
                else: b[y,x,:3]=a[min(H-1,y1),x,:3]
    S[n+'_p']=(b,ax,ay)
OLHO={'kau_copo0':[(60,47,75,54),(84,43,90,48)],'kau_copo1':[(57,44,71,50),(80,39,88,44)],'kau_copo6':[(57,47,71,53),(81,46,88,52)],'kau_copo7':[(55,48,69,55),(79,48,86,53)],
'ele_copo0':[(50,46,63,51),(71,45,80,49)],'ele_copo1':[(50,46,63,51),(71,45,80,48)],'ele_b0':[(48,51,62,56),(74,52,83,57)],'ele_b1':[(45,49,61,55),(72,49,81,55)],'ele_b2':[(50,51,64,56),(76,52,85,57)],
'kau_b0':[(44,46,58,53),(69,43,78,50)],'kau_b4':[(40,42,54,51),(65,37,75,46)],'kauu_b0':[(41,47,54,54),(65,45,75,52)],'kauu_b1':[(42,47,55,54),(66,43,75,50)],'kauu_b2':[(37,43,51,50),(61,38,71,45)],'kauu_b3':[(43,47,57,54),(67,43,77,49)],
'kau_pel_pe':[(30,29,38,34),(44,28,49,32)],'kau_pel_frente':[(31,28,39,33),(43,27,49,32)],'kau_pe':[(31,23,37,29)],'kau_frente':[(25,23,33,29),(39,23,44,27)],'kauu_pe':[(22,26,29,31),(34,26,39,30)],'kauu_frente':[(22,26,29,31),(34,26,39,31)],
'kauu_pel_pe':[(29,28,38,33),(44,28,50,32)],'kauu_pel_frente':[(28,28,37,33),(42,28,48,32)],'kauu_balcao0':[(31,28,40,33),(46,27,51,31)],'kauu_balcao1':[(31,29,38,34),(45,27,50,31)],'kauu_tedio':[(43,27,50,30)],
'ele_pel_pe':[(24,28,29,32)],'ele_pel_frente':[(23,28,29,32)],'ele_pe':[(34,23,41,27)],'ele_frente':[(24,21,31,25)],'ele_senta':[(30,39,39,43),(47,39,53,43)],'kau_mini0':[(35,27,42,32)],
**{'kauu_sorv_'+k:[(25,31,34,35),(39,32,45,35)] for k in ('segura','ergue','oferece','deu','recolhe')}}
for n,b in OLHO.items(): fecha(n,b)
if __name__=='__main__':
    from zoomi import z
    ks=[k for k in OLHO if '_copo' in k or '_b' in k and 'balcao' not in k]; z(S,[q for k in ks for q in (k,k+'_p')],'/tmp/a.png',1.6,10,100)
    ks=[k for k in OLHO if k not in ks]; z(S,[q for k in ks for q in (k,k+'_p')],'/tmp/b.png',3,14,52)
