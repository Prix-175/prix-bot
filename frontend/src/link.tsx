// Existing screens can keep Next's Link interface in the static frontend.
import React from 'react';
export default React.forwardRef<HTMLAnchorElement,any>(function Link({href,prefetch,replace,scroll,shallow,locale,legacyBehavior,passHref,...props},ref){
 const target=typeof href==='string'?href:(href?.pathname??'/')+(href?.query?'?'+new URLSearchParams(href.query):'');
 return <a ref={ref} href={target} {...props}/>;
});
