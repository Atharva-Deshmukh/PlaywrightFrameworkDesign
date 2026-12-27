/* 
Allows developers to create an isolated DOM structure inside an HTML element.

Uses:
1. DOM isolation: Keeps a component's internal structure separate.
2. CSS encapsulation: Styles inside the component generally don't affect the outside page, and outside styles generally don't affect its internals.

Shadow DOM has two modes:
- Open mode: JavaScript outside the component can access its Shadow Root through the host's shadowRoot property.
- Close mode: JavaScript outside the component cannot access its Shadow Root through the host's shadowRoot property.

Important: 
- Closed does not mean completely secure or invisible. 
- It just restricts ordinary access through the host's shadowRoot property; it is not a security boundary.
  Users can still inspect closed roots in browser DevTools.

All locators in Playwright by default work with elements in Shadow DOM. 

The exceptions are:
 Locating by XPath does not pierce shadow roots.
 Closed-mode shadow roots are not supported.


*/