'use strict';

// Small illustrative models. No access to a learner profile or network.
const Experiments=(()=>{
  // Accelerations along one axis toward the Moon. The origin accelerates
  // with the central marker. Values illustrate a gradient, not measured g.
  function tide(center,gradient) {
    if(!Number.isFinite(center) || !Number.isFinite(gradient) || gradient<0 || gradient>center)
      throw Error('Invalid acceleration pattern');
    return [center-gradient,center,center+gradient].map(value=>({value,relative:value-center}));
  }
  // An invented household has 15,000 and a fixed 6,000 bill. A reserve
  // and a loss tolerance are independent constraints on its options.
  function budget(reserve,decline) {
    if(!Number.isInteger(reserve) || reserve<0 || reserve>9000 ||
       !Number.isInteger(decline) || decline<0 || decline>100) throw Error('Invalid scenario');
    const available=15000-6000-reserve;
    const cases=[2000,5000].map(amount=>{
      const loss=amount*decline/100;
      return {amount,loss,funded:amount<=available,within:loss<=500};
    });
    return {available,cases};
  }
  const methods={'relative-acceleration':'explain','loss-limit':'decide'};
  function compatible(name,method) {
    return name===undefined || (typeof name==='string' && Object.hasOwn(methods,name) && methods[name]===method);
  }
  return {tide,budget,compatible};
})();
if(typeof module!=='undefined') module.exports=Experiments;
