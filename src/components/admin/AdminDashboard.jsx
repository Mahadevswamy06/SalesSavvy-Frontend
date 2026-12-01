import React, { useCallback, useEffect, useMemo, useState } from 'react';
import apiClient from '../../api/apiClient';
import { getProducts, getCategories } from '../../api';
import { formatCurrency, formatDate } from '../../utils';
import { useAuth } from '../../context/AuthContext';
import { Navigate, Link } from 'react-router-dom';

const tabs = ['Overview', 'Products', 'Categories', 'Orders', 'Reports', 'Users'];
const cardStyle = { background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '18px' };
const fieldStyle = { width: '100%', padding: '10px 12px', border: '1px solid var(--border-light)', borderRadius: '8px', background: 'var(--bg-card)', color: 'var(--text-primary)' };
const buttonStyle = { padding: '9px 13px', borderRadius: '8px', border: '1px solid var(--border-light)', cursor: 'pointer', fontWeight: 600 };
const Skeleton = ({ rows = 4 }) => <div aria-busy="true" style={{ display: 'grid', gap: 12 }}><style>{'@keyframes adminShimmer{0%{background-position:-500px 0}100%{background-position:500px 0}}.admin-skeleton{height:42px;border-radius:8px;background:linear-gradient(90deg,var(--bg-secondary) 25%,var(--bg-tertiary) 50%,var(--bg-secondary) 75%);background-size:1000px 100%;animation:adminShimmer 1.3s infinite}@media(prefers-reduced-motion:reduce){.admin-skeleton{animation:none}}'}</style>{Array.from({length:rows},(_,i)=><div className="admin-skeleton" key={i}/>)}</div>;

export const AdminDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [report, setReport] = useState(null);
  const [reportType, setReportType] = useState('overall');
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0,10));
  const [reportMonth, setReportMonth] = useState(String(new Date().getMonth()+1));
  const [reportYear, setReportYear] = useState(String(new Date().getFullYear()));
  const [productSearch, setProductSearch] = useState('');
  const [categoryDraft, setCategoryDraft] = useState({ categoryName: '', categoryImage: '' });
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [users, setUsers] = useState([]);
  const [newUserDraft, setNewUserDraft] = useState({username:'',email:'',password:'',role:'CUSTOMER'});
  const [productDraft, setProductDraft] = useState({ name:'', description:'', price:'', stock:'', categoryId:'', imageUrl:'' });
  const [bulkJson, setBulkJson] = useState('');
  const [userId, setUserId] = useState('');
  const [foundUser, setFoundUser] = useState(null);
  const [userDraft, setUserDraft] = useState({ username:'', email:'', role:'CUSTOMER' });
  const [notice, setNotice] = useState('');

  const refreshCatalog = useCallback(async () => {
    const [p,c] = await Promise.all([getProducts(), getCategories()]);
    setProducts(p || []); setCategories(c || []);
  }, []);
  const refreshUsers = useCallback(async () => { const data = await apiClient.get('/admin/user/all'); setUsers(Array.isArray(data) ? data : []); }, []);
  const refreshOrders = useCallback(async () => {
    const data = await apiClient.get('/admin/orders');
    setOrders(Array.isArray(data) ? data : []);
  }, []);
  const loadInitial = useCallback(async () => {
    setLoading(true); setError('');
    try { await Promise.all([refreshCatalog(), refreshOrders()]); }
    catch (e) { setError(e.message || 'Unable to load administrator data.'); }
    finally { setLoading(false); }
  }, [refreshCatalog, refreshOrders]);
  useEffect(() => { loadInitial(); }, [loadInitial]);
  useEffect(() => { if (tab === 'Users') refreshUsers().catch(e => setError(e.message || 'Unable to load users.')); }, [tab, refreshUsers]);

  const runAction = async (action, successMessage) => {
    setBusy(true); setError(''); setNotice('');
    try { await action(); setNotice(successMessage); }
    catch (e) { setError(e.message || 'The operation failed.'); }
    finally { setBusy(false); }
  };

  const saveProduct = (e) => {
    e.preventDefault();
    runAction(async () => {
      const payload = { ...productDraft, price:Number(productDraft.price), stock:Number(productDraft.stock), categoryId:Number(productDraft.categoryId) };
      if (editingProduct) await apiClient.put('/admin/products/' + editingProduct.id, payload);
      else await apiClient.post('/admin/products/add', payload);
      setProductDraft({ name:'', description:'', price:'', stock:'', categoryId:'', imageUrl:'' });
      setEditingProduct(null); await refreshCatalog();
    }, editingProduct ? 'Product updated.' : 'Product added.');
  };
  const editProduct = (p) => { setEditingProduct(p); setProductDraft({ name:p.name||'', description:p.description||'', price:String(p.price??''), stock:String(p.stock??''), categoryId:String(p.categoryId||''), imageUrl:p.image||'' }); setTab('Products'); window.scrollTo({top:0,behavior:'smooth'}); };
  const deleteProduct = (p) => {
    if (!window.confirm('Delete "' + p.name + '"? This cannot be undone.')) return;
    runAction(async () => { await apiClient.delete('/admin/products/delete', { productId:p.id }); await refreshCatalog(); }, 'Product deleted.');
  };
  const addBulk = () => {
    let parsed;
    try { parsed = JSON.parse(bulkJson); if (!Array.isArray(parsed) || !parsed.length) throw new Error(); }
    catch { setError('Bulk data must be a non-empty JSON array of product objects.'); return; }
    runAction(async () => { await apiClient.post('/admin/products/add/bulk', parsed); setBulkJson(''); await refreshCatalog(); }, 'Bulk products added.');
  };
  const saveCategory = (e) => {
    e.preventDefault();
    runAction(async () => {
      if (editingCategory) await apiClient.put('/admin/categories/' + editingCategory.categoryId, categoryDraft);
      else await apiClient.post('/admin/categories', categoryDraft);
      setCategoryDraft({ categoryName:'', categoryImage:'' }); setEditingCategory(null); await refreshCatalog();
    }, editingCategory ? 'Category updated.' : 'Category added.');
  };
  const removeCategory = (category) => {
    if (!window.confirm('Delete category "' + category.categoryName + '"?')) return;
    runAction(async () => { await apiClient.delete('/admin/categories/' + category.categoryId); await refreshCatalog(); }, 'Category deleted.');
  };
  const updateOrder = (orderId, status) => runAction(async () => {
    await apiClient.put('/admin/orders/' + encodeURIComponent(orderId) + '/status', { status });
    await refreshOrders();
  }, 'Order status updated.');
  const loadReport = () => runAction(async () => {
    let endpoint = '/admin/business/overall';
    if (reportType === 'daily') endpoint = '/admin/business/daily?date=' + reportDate;
    if (reportType === 'monthly') endpoint = '/admin/business/monthly?month=' + reportMonth + '&year=' + reportYear;
    if (reportType === 'yearly') endpoint = '/admin/business/yearly?year=' + reportYear;
    setReport(await apiClient.get(endpoint));
  }, 'Report loaded.');
  const findUser = () => runAction(async () => {
    const result = await apiClient.get('/admin/user/getbyid?userId=' + encodeURIComponent(userId));
    setFoundUser(result); setUserDraft({ username:result.username || '', email:result.email || '', role:result.role || 'CUSTOMER' });
  }, 'User loaded.');
  const createUser = (e) => {
    e.preventDefault();
    runAction(async () => {
      await apiClient.post('/admin/user/create', newUserDraft);
      setNewUserDraft({username:'',email:'',password:'',role:'CUSTOMER'});
      await refreshUsers();
    }, 'User created.');
  };
  const deleteUser = (target) => { if (!window.confirm('Delete user ' + target.username + '? This cannot be undone.')) return; runAction(async () => { await apiClient.delete('/admin/user/' + target.userId); await refreshUsers(); if (String(foundUser?.userId) === String(target.userId)) setFoundUser(null); }, 'User deleted.'); };
  const updateUser = (e) => {
    e.preventDefault();
    runAction(async () => {
      const result = await apiClient.put('/admin/user/modify', { userId:Number(userId), ...userDraft });
      setFoundUser(result);
    }, 'User updated. Existing login tokens were invalidated by the backend.');
  };

  useEffect(() => { if (tab === 'Users') refreshUsers().catch(e => setError(e.message || 'Unable to load users.')); }, [tab, refreshUsers]);

  const filteredProducts = useMemo(() => products.filter(p => !productSearch || (p.name+' '+p.category).toLowerCase().includes(productSearch.toLowerCase())), [products, productSearch]);
  const totalStock = products.reduce((sum,p)=>sum+Number(p.stock||0),0);
  const lowStock = products.filter(p=>Number(p.stock||0)<5).length;
  const input = (label, value, onChange, props={}) => <label style={{display:'grid',gap:6,fontSize:13,fontWeight:600}}>{label}<input style={fieldStyle} value={value} onChange={e=>onChange(e.target.value)} {...props}/></label>;
  const tableWrap = (children) => <div style={{...cardStyle,padding:0,overflowX:'auto'}}>{children}</div>;
  const table = (headers, rows) => tableWrap(<table style={{width:'100%',borderCollapse:'collapse',fontSize:14,textAlign:'left'}}><thead><tr style={{background:'var(--bg-secondary)'}}>{headers.map(h=><th key={h} style={{padding:12,whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table>);

  if (authLoading) return <section className="container" style={{padding:'40px 20px'}}><Skeleton rows={6}/></section>;
  if (!user) return <Navigate to="/login?redirect=%2Fadmin%2Fdashboard" replace/>;
  if (user.role !== 'ADMIN') return <section className="container" style={{padding:'60px 20px',textAlign:'center'}}><h2>Administrator access required</h2><p style={{margin:'12px 0 20px',color:'var(--text-secondary)'}}>This dashboard is only available to admin accounts.</p><Link className="btn btn-primary" to="/account">Go to My Account</Link></section>;
  return <section className="container" style={{display:'grid',gap:18,minWidth:0,paddingTop:28,paddingBottom:50}}>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <div><h1 style={{fontSize:'1.55rem',fontWeight:800}}>Admin Dashboard</h1><p style={{color:'var(--text-muted)',fontSize:14}}>Store operations and reports from your backend</p></div>
      <button style={buttonStyle} disabled={busy || loading} onClick={loadInitial}>Refresh data</button>
    </header>
    <nav style={{display:'flex',gap:8,overflowX:'auto',paddingBottom:4}}>{tabs.map(t=><button key={t} onClick={()=>setTab(t)} style={{...buttonStyle,whiteSpace:'nowrap',background:tab===t?'var(--bg-tertiary)':'var(--bg-card)',color:tab===t?'var(--color-brand-primary)':'var(--text-secondary)',borderColor:tab===t?'var(--color-brand-primary)':'var(--border-light)'}}>{t}</button>)}</nav>
    {error && <div role="alert" style={{...cardStyle,color:'var(--color-danger)'}}>{error}</div>}
    {notice && <div role="status" style={{...cardStyle,color:'var(--color-success)'}}>{notice}</div>}
    {loading ? <div style={cardStyle}><Skeleton rows={7}/></div> : <>
      {tab==='Overview' && <><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
        {[['Products',products.length],['Categories',categories.length],['Orders',orders.length],['Total stock units',totalStock],['Low stock products',lowStock]].map(([label,value])=><div key={label} style={cardStyle}><div style={{fontSize:13,color:'var(--text-muted)'}}>{label}</div><strong style={{fontSize:26}}>{value}</strong></div>)}
      </div><div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:8}}>Quick actions</h3><p style={{color:'var(--text-secondary)',fontSize:14}}>Manage catalog, maintain categories, process orders and inspect business reports. Figures shown here are fetched from the backend.</p><div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:14}}>{['Products','Categories','Orders','Reports','Users'].map(t=><button key={t} style={buttonStyle} onClick={()=>setTab(t)}>{t}</button>)}</div></div></>}
      {tab==='Products' && <div style={{display:'grid',gap:14}}>
        <div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:12}}>{editingProduct ? 'Edit product #' + editingProduct.id : 'Add product'}</h3><form onSubmit={saveProduct} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:12}}>
          {input('Product name',productDraft.name,v=>setProductDraft({...productDraft,name:v}),{required:true})}
          {input('Price (₹)',productDraft.price,v=>setProductDraft({...productDraft,price:v}),{type:'number',min:'0',step:'0.01',required:true})}
          {input('Stock',productDraft.stock,v=>setProductDraft({...productDraft,stock:v}),{type:'number',min:'0',required:true})}
          <label style={{display:'grid',gap:6,fontSize:13,fontWeight:600}}>Category<select style={fieldStyle} value={productDraft.categoryId} onChange={e=>setProductDraft({...productDraft,categoryId:e.target.value})} required><option value="">Choose category</option>{categories.map(c=><option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}</select></label>
          <div style={{gridColumn:'1/-1'}}>{input('Image URL',productDraft.imageUrl,v=>setProductDraft({...productDraft,imageUrl:v}),{type:'url',required:true})}</div>
          <label style={{display:'grid',gap:6,fontSize:13,fontWeight:600,gridColumn:'1/-1'}}>Description<textarea style={{...fieldStyle,minHeight:80}} value={productDraft.description} onChange={e=>setProductDraft({...productDraft,description:e.target.value})} required/></label>
          <button className="btn btn-primary" disabled={busy} type="submit">{busy?'Saving…':(editingProduct?'Save changes':'Add product')}</button>{editingProduct&&<button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>{setEditingProduct(null);setProductDraft({name:'',description:'',price:'',stock:'',categoryId:'',imageUrl:''})}}>Cancel edit</button>}
        </form></div>
        <div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:12}}>Bulk add products</h3><textarea style={{...fieldStyle,minHeight:110,fontFamily:'monospace'}} placeholder='[{"name":"Product","description":"Details","price":999,"stock":10,"categoryId":1,"imageUrl":"https://..."}]' value={bulkJson} onChange={e=>setBulkJson(e.target.value)}/><button className="btn btn-secondary" disabled={busy} style={{marginTop:10}} onClick={addBulk}>Import JSON</button></div>
        <div style={cardStyle}><div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap',alignItems:'center',marginBottom:12}}><h3 style={{fontWeight:700}}>Product catalog ({filteredProducts.length})</h3><input style={{...fieldStyle,maxWidth:260}} placeholder="Search products" value={productSearch} onChange={e=>setProductSearch(e.target.value)}/></div>
          {table(['Product','Category','Price','Stock','Action'],filteredProducts.map(p=><tr key={p.id} style={{borderTop:'1px solid var(--border-light)'}}><td style={{padding:10}}><div style={{display:'flex',alignItems:'center',gap:9}}>{p.image&&<img src={p.image} alt="" style={{width:42,height:42,objectFit:'cover',borderRadius:6}}/>}<span>{p.name}<small style={{display:'block',color:'var(--text-muted)'}}>#{p.id}</small></span></div></td><td style={{padding:10}}>{p.category}</td><td style={{padding:10}}>{formatCurrency(p.price)}</td><td style={{padding:10}}>{p.stock}</td><td style={{padding:10,display:'flex',gap:6}}><button style={buttonStyle} disabled={busy} onClick={()=>editProduct(p)}>Edit</button><button style={{...buttonStyle,color:'var(--color-danger)'}} disabled={busy} onClick={()=>deleteProduct(p)}>Delete</button></td></tr>)))}
        </div>
      </div>}
      {tab==='Categories' && <div style={{display:'grid',gap:14}}>
        <form style={cardStyle} onSubmit={saveCategory}><h3 style={{fontWeight:700,marginBottom:12}}>{editingCategory?'Edit category':'Add category'}</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:12}}>{input('Category name',categoryDraft.categoryName,v=>setCategoryDraft({...categoryDraft,categoryName:v}),{required:true})}{input('Category image URL',categoryDraft.categoryImage,v=>setCategoryDraft({...categoryDraft,categoryImage:v}),{type:'url'})}</div><div style={{display:'flex',gap:8,marginTop:12}}><button className="btn btn-primary" disabled={busy}>{editingCategory?'Save category':'Add category'}</button>{editingCategory&&<button type="button" className="btn btn-secondary" onClick={()=>{setEditingCategory(null);setCategoryDraft({categoryName:'',categoryImage:''})}}>Cancel</button>}</div></form>
        {table(['Category','ID','Products / actions'],categories.map(c=><tr key={c.categoryId} style={{borderTop:'1px solid var(--border-light)'}}><td style={{padding:12}}>{c.categoryName}</td><td style={{padding:12}}>{c.categoryId}</td><td style={{padding:12,display:'flex',gap:8}}><button style={buttonStyle} onClick={()=>{setEditingCategory(c);setCategoryDraft({categoryName:c.categoryName||'',categoryImage:c.categoryImage||''})}}>Edit</button><button style={{...buttonStyle,color:'var(--color-danger)'}} disabled={busy} onClick={()=>removeCategory(c)}>Delete</button></td></tr>))}
      </div>}
      {tab==='Orders' && <div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:12}}>All customer orders</h3>{table(['Order','Customer','Date','Amount','Status','Update status'],orders.map((o,i)=>{const id=o.orderId??o.order_id??o.id;const status=o.status||o.orderStatus||'PENDING';return <tr key={id||i} style={{borderTop:'1px solid var(--border-light)'}}><td style={{padding:10}}>{id}</td><td style={{padding:10}}>{o.shippingName||o.customerName||o.shippingEmail||o.email||'—'}</td><td style={{padding:10}}>{formatDate(o.createdAt||o.created_at||o.date)}</td><td style={{padding:10}}>{formatCurrency(o.totalAmount??o.total_amount??o.orderTotal??0)}</td><td style={{padding:10}}>{status}</td><td style={{padding:10}}><select style={{...fieldStyle,minWidth:135}} value={status} disabled={busy} onChange={e=>updateOrder(id,e.target.value)}>{['PROCESSING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED'].map(s=><option key={s}>{s}</option>)}</select></td></tr>}))}</div>}
      {tab==='Reports' && <div style={{display:'grid',gap:14}}><div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:12}}>Business reports</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10}}><label style={{display:'grid',gap:6,fontSize:13}}>Report period<select style={fieldStyle} value={reportType} onChange={e=>setReportType(e.target.value)}>{['overall','daily','monthly','yearly'].map(x=><option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label>{reportType==='daily'&&input('Date',reportDate,setReportDate,{type:'date'})}{['monthly','yearly'].includes(reportType)&&input('Year',reportYear,setReportYear,{type:'number',min:2000,max:2100})}{reportType==='monthly'&&<label style={{display:'grid',gap:6,fontSize:13}}>Month<select style={fieldStyle} value={reportMonth} onChange={e=>setReportMonth(e.target.value)}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(2000,i,1).toLocaleString('en',{month:'long'})}</option>)}</select></label>}</div><button className="btn btn-primary" disabled={busy} style={{marginTop:12}} onClick={loadReport}>Generate report</button></div>
        {report&&<div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:8}}>Report result</h3><strong style={{fontSize:28}}>{formatCurrency(report.totalBusiness||0)}</strong><p style={{color:'var(--text-muted)',fontSize:13}}>Total business from successful orders</p><h4 style={{fontWeight:700,marginTop:18,marginBottom:8}}>Category sales (units)</h4>{Object.entries(report.categorySales||{}).map(([name,count])=><div key={name} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderTop:'1px solid var(--border-light)'}}><span>{name}</span><strong>{count}</strong></div>)}</div>}</div>}
      {tab==='Users' && <div style={{display:'grid',gap:14}}>
        <form style={cardStyle} onSubmit={createUser}><h3 style={{fontWeight:700,marginBottom:12}}>Create user</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
          {input('Username',newUserDraft.username,v=>setNewUserDraft({...newUserDraft,username:v}),{required:true})}
          {input('Email',newUserDraft.email,v=>setNewUserDraft({...newUserDraft,email:v}),{type:'email',required:true})}
          {input('Temporary password (min 8 characters)',newUserDraft.password,v=>setNewUserDraft({...newUserDraft,password:v}),{type:'password',minLength:8,required:true})}
          <label style={{display:'grid',gap:6,fontSize:13}}>Role<select style={fieldStyle} value={newUserDraft.role} onChange={e=>setNewUserDraft({...newUserDraft,role:e.target.value})}><option>CUSTOMER</option><option>ADMIN</option></select></label>
        </div><button className="btn btn-primary" disabled={busy} style={{marginTop:12}}>Create user</button><p style={{fontSize:12,color:'var(--text-muted)',marginTop:8}}>Share the temporary password securely with the new user. Never send it through a public channel.</p></form><div style={cardStyle}><div style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'center',flexWrap:'wrap'}}><div><h3 style={{fontWeight:700}}>All registered users</h3><p style={{fontSize:13,color:'var(--text-muted)'}}>{users.length} users from backend</p></div><button style={buttonStyle} onClick={()=>refreshUsers()} disabled={busy}>Refresh</button></div>{table(['ID','Username','Email','Role','Created','Actions'],users.map(u=><tr key={u.userId} style={{borderTop:'1px solid var(--border-light)'}}><td style={{padding:10}}>{u.userId}</td><td style={{padding:10}}>{u.username}</td><td style={{padding:10}}>{u.email}</td><td style={{padding:10}}>{u.role}</td><td style={{padding:10}}>{formatDate(u.createdAt)}</td><td style={{padding:10,display:'flex',gap:6}}><button style={buttonStyle} onClick={()=>{setFoundUser(u);setUserId(String(u.userId));setUserDraft({username:u.username||'',email:u.email||'',role:u.role||'CUSTOMER'});}}>Edit</button><button style={{...buttonStyle,color:'var(--color-danger)'}} disabled={busy||String(u.userId)===String(user?.id)} onClick={()=>deleteUser(u)}>Delete</button></td></tr>))}</div><div style={cardStyle}><h3 style={{fontWeight:700,marginBottom:12}}>Find user by ID</h3><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><input style={{...fieldStyle,maxWidth:220}} type="number" min="1" placeholder="User ID" value={userId} onChange={e=>setUserId(e.target.value)}/><button className="btn btn-primary" disabled={busy||!userId} onClick={findUser}>Find user</button></div><p style={{fontSize:13,color:'var(--text-muted)',marginTop:10}}>You can select a user from the list above or look one up directly by ID.</p></div>
        {foundUser&&<form style={cardStyle} onSubmit={updateUser}><h3 style={{fontWeight:700,marginBottom:12}}>Edit user #{foundUser.userId}</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>{input('Username',userDraft.username,v=>setUserDraft({...userDraft,username:v}))}{input('Email',userDraft.email,v=>setUserDraft({...userDraft,email:v}),{type:'email'})}<label style={{display:'grid',gap:6,fontSize:13}}>Role<select style={fieldStyle} value={userDraft.role} onChange={e=>setUserDraft({...userDraft,role:e.target.value})}><option>CUSTOMER</option><option>ADMIN</option></select></label></div><button className="btn btn-primary" disabled={busy} style={{marginTop:12}}>Update user</button><p style={{fontSize:12,color:'var(--text-muted)',marginTop:8}}>Updating a user invalidates their existing JWT tokens according to the backend service.</p></form>}</div>}
    </>}
  </section>;
};

export default AdminDashboard;
