'use strict';
const limit = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
class Round {
  constructor(random=Math.random) {
    this.random=random;
    this.time=0; this.score=0; this.lives=3; this.combo=0; this.peak=0;
    this.boost=0; this.stung=0; this.chew=0; this.num=0;
    this.track=.5; this.target=.5; this.pos=.5; this.lean=0;
    this.items=[]; this.next=0; this.nextChilli=4;
  }
  get remaining(){return Math.max(0,Math.ceil(45-this.time))}
  get done(){return !this.lives || this.time>=45}
  spawn(){
    const i=this.num++, hot=i===this.nextChilli;
    const rate=this.time/45;
    const kind=hot?'pepper':['donut','cake','flan'][Math.floor(3*this.random())];
    let x=this.track;
    if(hot){
      this.nextChilli+=3+Math.floor(3*this.random());
      x=limit(this.track+(this.random()-.5)*.48,.03,.97)
    }else if(i>0){
      const step=(.13+this.random()*.23)*(this.random()<.5?-1:1);
      x+=step;
      if(x<0||x>1)x=this.track-step;
      this.track=x;
    }
    this.items.push({kind,x,hot,t:0,dt:2.08-rate*.81,tilt:this.random()-.5,miss:false});
    this.next+=.78-.35*rate+this.random()*.08;
  }
  step(dt,axis,len,actor,size,depth,onEvent){
    if(this.done)return;
    this.time=Math.min(45,this.time+dt);
    this.boost=Math.max(0,this.boost-dt);
    this.chew=Math.max(0,this.chew-dt);
    this.stung=Math.max(0,this.stung-dt);
    const last=this.pos;
    if(axis)this.target=limit(this.pos+axis*dt*1.08,0,1);
    this.pos+=limit(this.target-this.pos,-dt*2.45,dt*2.45);
    this.lean+=(limit((this.pos-last)/dt,-1,1)-this.lean)*Math.min(1,dt*13);
    this.next-=dt;
    if(this.next<=0 && this.time+2.1-.82*this.time/45<45)this.spawn();
    for(const food of this.items){
      food.t+=dt/food.dt;
      const y=(.64*food.t+.36*food.t*food.t-1)*depth;
      const d=Math.abs(food.x-this.pos)*len;
      const grab=food.hot ? actor*.25+size*.21 : actor*.385+size*.31;
      if(!food.miss && y>=-(food.hot?.165:.20)*actor-size*.23 && y<=actor*.24 && d<grab){
        food.remove=true;
        if(food.hot){
          if(this.stung<=0){
            this.lives--; this.boost=0; this.combo=0; this.stung=.72;
            onEvent('hot',food);
            if(!this.lives)break;
          }
        }else{
          const award=this.boost>0?20:10;
          this.score+=award; this.combo++; this.peak=Math.max(this.peak,this.combo); this.chew=.23;
          this.stung=0;
          onEvent('eat',food,award);
          if(this.combo%5===0){this.boost=5;onEvent('fever',food)}
        }
      }else if(!food.miss && y>actor*.24){
        food.miss=true;
        if(!food.hot){
          if(this.combo>=3)onEvent('miss',food);
          this.combo=0;
        }
      }
      if(y>depth*.9+size)food.remove=true;
    }
    this.items=this.items.filter(item=>!item.remove);
  }
}
