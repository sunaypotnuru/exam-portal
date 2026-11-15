import * as React from 'preact/compat';
import * as Client from 'preact/compat/client';

if (typeof window !== 'undefined') {
  window.React = React;
  window.ReactDOM = { ...React, ...Client };
}

export { React, Client };
