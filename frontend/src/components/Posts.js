import React, { useState, useEffect } from 'react';
import { Box, Tabs, Tab, Button, Typography, Modal, TextField, Card, CardContent, CardActions, Link, LinearProgress, IconButton, Badge, Dialog, DialogTitle, DialogContent, DialogActions as MuiDialogActions } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import CommentIcon from '@mui/icons-material/Comment';
import ShareIcon from '@mui/icons-material/Share';
import axios from 'axios';

function AddPostModal({ open, onClose, onPost }) {
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [projectLink, setProjectLink] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const handleSubmit = async () => {
    if (!content.trim()) {
      setError('Content is required');
      return;
    }
    // Use FormData to include file
    const formData = new FormData();
    formData.append('content', content);
    formData.append('mediaUrl', mediaUrl);
    formData.append('projectLink', projectLink);
    if (file) formData.append('file', file);
    await onPost(formData, !!file); // Pass flag if file is present
    setContent(''); setMediaUrl(''); setProjectLink(''); setFile(null); setError('');
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={{ p: 4, bgcolor: 'background.paper', borderRadius: 2, boxShadow: 3, width: 400, mx: 'auto', mt: 10 }}>
        <Typography variant="h6" gutterBottom>Add a Post</Typography>
        <TextField label="Content" value={content} onChange={e => setContent(e.target.value)} fullWidth multiline rows={3} sx={{ mb: 2 }} />
        <TextField label="Media URL (optional)" value={mediaUrl} onChange={e => setMediaUrl(e.target.value)} fullWidth sx={{ mb: 2 }} />
        <TextField label="Project Link (optional)" value={projectLink} onChange={e => setProjectLink(e.target.value)} fullWidth sx={{ mb: 2 }} />
        <Button variant="outlined" component="label" sx={{ mb: 2 }}>
          Upload File
          <input type="file" accept="image/*,application/pdf" hidden onChange={e => setFile(e.target.files[0])} />
        </Button>
        {file && <Typography variant="body2" sx={{ mb: 1 }}>Selected: {file.name}</Typography>}
        {error && <Typography color="error">{error}</Typography>}
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Post</Button>
        </Box>
      </Box>
    </Modal>
  );
}

function CommentDialog({ open, onClose, comments, onAdd, newComment, setNewComment, loading }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Comments</DialogTitle>
      <DialogContent>
        {comments.length === 0 && <Typography>No comments yet.</Typography>}
        {comments.map((c) => (
          <Box key={c.id} sx={{ mb: 1, p: 1, bgcolor: '#f5f5f5', borderRadius: 1 }}>
            <Typography variant="body2"><b>{c.author?.full_name || 'User'}:</b> {c.content}</Typography>
            <Typography variant="caption" color="text.secondary">{new Date(c.createdAt).toLocaleString()}</Typography>
          </Box>
        ))}
        <TextField
          label="Add a comment"
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          fullWidth
          multiline
          rows={2}
          sx={{ mt: 2 }}
        />
      </DialogContent>
      <MuiDialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button onClick={onAdd} variant="contained" disabled={loading || !newComment.trim()}>Post</Button>
      </MuiDialogActions>
    </Dialog>
  );
}

export default function Posts() {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState(0);
  const [myPosts, setMyPosts] = useState([]);
  const [otherPosts, setOtherPosts] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const token = localStorage.getItem('token');

  // Like/Comment/Share state
  const [likeCounts, setLikeCounts] = useState({});
  const [likedPosts, setLikedPosts] = useState([]);
  const [commentCounts, setCommentCounts] = useState({});
  const [shareCounts, setShareCounts] = useState({});
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [activeComments, setActiveComments] = useState([]);
  const [activePostId, setActivePostId] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);

  const fetchMyPosts = async () => {
    const res = await axios.get('http://localhost:5000/api/posts/my', { headers: { Authorization: `Bearer ${token}` } });
    setMyPosts(res.data);
  };
  const fetchOtherPosts = async () => {
    const res = await axios.get('http://localhost:5000/api/posts/others', { headers: { Authorization: `Bearer ${token}` } });
    setOtherPosts(res.data);
  };
  // Fetch likes, comments, shares counts for posts
  const fetchInteractionCounts = async (posts) => {
    const likeCountsObj = {};
    const commentCountsObj = {};
    const shareCountsObj = {};
    for (const post of posts) {
      // Likes
      try {
        const likeRes = await axios.get(`http://localhost:5000/api/likes/received`, { headers: { Authorization: `Bearer ${token}` } });
        likeCountsObj[post.id] = likeRes.data.filter(l => l.Post.id === post.id).length;
      } catch { likeCountsObj[post.id] = 0; }
      // Comments
      try {
        const commentRes = await axios.get(`http://localhost:5000/api/comments/${post.id}`, { headers: { Authorization: `Bearer ${token}` } });
        commentCountsObj[post.id] = commentRes.data.length;
      } catch { commentCountsObj[post.id] = 0; }
      // Shares
      try {
        const shareRes = await axios.get(`http://localhost:5000/api/shares/${post.id}`, { headers: { Authorization: `Bearer ${token}` } });
        shareCountsObj[post.id] = shareRes.data.length;
      } catch { shareCountsObj[post.id] = 0; }
    }
    setLikeCounts(likeCountsObj);
    setCommentCounts(commentCountsObj);
    setShareCounts(shareCountsObj);
  };

  // Fetch liked posts for this user
  const fetchLikedPosts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/likes/my', { headers: { Authorization: `Bearer ${token}` } });
      setLikedPosts(res.data.map(l => l.postId));
    } catch {
      setLikedPosts([]);
    }
  };

  useEffect(() => {
    fetchMyPosts();
    fetchOtherPosts();
    fetchLikedPosts();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    fetchInteractionCounts([...myPosts, ...otherPosts]);
    // eslint-disable-next-line
  }, [myPosts, otherPosts]);

  // Like handler
  const handleLike = async (postId) => {
    try {
      await axios.post('http://localhost:5000/api/likes/like', { postId }, { headers: { Authorization: `Bearer ${token}` } });
      fetchLikedPosts();
      setLikeCounts(lc => ({ ...lc, [postId]: (lc[postId] || 0) + 1 }));
    } catch (e) {
      // Already liked or error
    }
  };
  // Comment dialog handlers
  const handleOpenComments = async (postId) => {
    setActivePostId(postId);
    setCommentDialogOpen(true);
    setCommentLoading(true);
    try {
      const res = await axios.get(`http://localhost:5000/api/comments/${postId}`, { headers: { Authorization: `Bearer ${token}` } });
      setActiveComments(res.data);
    } catch {
      setActiveComments([]);
    }
    setCommentLoading(false);
    setNewComment("");
  };
  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    setCommentLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/comments`, { postId: activePostId, content: newComment }, { headers: { Authorization: `Bearer ${token}` } });
      const res = await axios.get(`http://localhost:5000/api/comments/${activePostId}`, { headers: { Authorization: `Bearer ${token}` } });
      setActiveComments(res.data);
      setCommentCounts(cc => ({ ...cc, [activePostId]: (cc[activePostId] || 0) + 1 }));
      setNewComment("");
    } catch {}
    setCommentLoading(false);
  };
  // Share handler
  const handleShare = async (postId) => {
    try {
      await axios.post('http://localhost:5000/api/shares', { postId }, { headers: { Authorization: `Bearer ${token}` } });
      setShareCounts(sc => ({ ...sc, [postId]: (sc[postId] || 0) + 1 }));
      alert('Post shared!');
    } catch (e) {
      alert('Already shared or error.');
    }
  };

  const handlePost = async (data, isFile) => {
    setUploadProgress(0);
    setUploading(true);
    try {
      if (isFile) {
        await axios.post('http://localhost:5000/api/posts', data, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
          },
        });
      } else {
        await axios.post('http://localhost:5000/api/posts', data, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      fetchMyPosts();
      fetchOtherPosts();
    } finally {
      setTimeout(() => setUploading(false), 500); // Hide progress bar after a short delay
    }
  };
  const handleAddPost = handlePost;
  return (
    <Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="My Posts" />
        <Tab label="Other Users’ Posts" />
      </Tabs>
      <>
        {tab === 0 && (
          <>
            {uploading && <LinearProgress variant="determinate" value={uploadProgress} sx={{ mb: 2 }} />}
            <Button variant="contained" sx={{ mb: 2 }} onClick={() => setAddOpen(true)}>
              Add Post
            </Button>
            {/* Filter posts after 2025-04-19 */}
            {(() => {
              const filterDate = new Date('2025-04-19');
              const filteredMyPosts = myPosts.filter(post => new Date(post.createdAt) > filterDate);
              return filteredMyPosts.length === 0 ? <Typography>No posts yet.</Typography> : filteredMyPosts.map(post => (
                <Card key={post.id} sx={{ maxWidth: 500, margin: '32px auto', borderRadius: 4, boxShadow: 6, position: 'relative', overflow: 'visible' }}>
                  {/* Header */}
                  <Box sx={{ display: 'flex', alignItems: 'center', px: 2, pt: 2 }}>
                    <img
                      src={post.author?.profilePic ? `http://localhost:5000${post.author.profilePic}` : 'https://ui-avatars.com/api/?name=' + encodeURIComponent(post.author?.full_name || 'User') + '&background=90caf9&color=fff&rounded=true&size=48'}
                      alt="Profile"
                      style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', marginRight: 14, border: '2px solid #1976d2', boxShadow: '0 2px 8px rgba(25,118,210,0.10)' }}
                    />
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{post.author?.full_name || 'User'}</Typography>
                      <Typography variant="caption" color="text.secondary">{new Date(post.createdAt).toLocaleString()}</Typography>
                    </Box>
                  </Box>
                  {/* Description always above media */}
                  {post.content && (
                    <CardContent sx={{ pb: 1 }}>
                      <Typography variant="body1" sx={{ fontWeight: 600, mb: 1 }}>{post.content}</Typography>
                    </CardContent>
                  )}
                  {/* Media */}
                  {post.mediaUrl && (
                    <Box sx={{ position: 'relative', mt: 2 }}>
                      {/[.](jpg|jpeg|png|gif)$/i.test(post.mediaUrl) ? (
                        <img src={`http://localhost:5000${post.mediaUrl}`} alt="Media" style={{ width: '100%', maxHeight: 350, objectFit: 'cover', borderRadius: 8 }} />
                      ) : (
                        <Link href={`http://localhost:5000${post.mediaUrl}`} target="_blank" rel="noopener noreferrer">Download File</Link>
                      )}
                    </Box>
                  )}
                  {/* Project link */}
                  {post.projectLink && <Typography sx={{ px: 2, mb: 1 }}><Link href={post.projectLink} target="_blank">Project Link</Link></Typography>}
                  {/* Action bar */}
                  <CardActions sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2, pb: 1 }}>
                    <IconButton color={likedPosts.includes(post.id) ? 'error' : 'default'} onClick={() => handleLike(post.id)} disabled={likedPosts.includes(post.id)}>
                      <Badge badgeContent={likeCounts[post.id] || 0} color="error">
                        <FavoriteIcon />
                      </Badge>
                    </IconButton>
                    <IconButton onClick={() => handleOpenComments(post.id)}>
                      <Badge badgeContent={commentCounts[post.id] || 0} color="primary">
                        <CommentIcon />
                      </Badge>
                    </IconButton>
                    <IconButton onClick={() => handleShare(post.id)}>
                      <Badge badgeContent={shareCounts[post.id] || 0} color="secondary">
                      <ShareIcon />
                    </Badge>
                  </IconButton>
                </CardActions>
              </Card>
              ));
            })()}
          </>
        )}
        {tab === 1 && (
          <>
            {/* Filter posts after 2025-04-19 */}
            {(() => {
              const filterDate = new Date('2025-04-19');
              const filteredOtherPosts = otherPosts.filter(post => new Date(post.createdAt) > filterDate);
              return filteredOtherPosts.length === 0 ? <Typography>No posts yet.</Typography> : filteredOtherPosts.map(post => (
                <Card key={post.id} sx={{ maxWidth: 500, margin: '32px auto', borderRadius: 4, boxShadow: 6, position: 'relative', overflow: 'visible' }}>
                  {/* Header */}
                  <Box sx={{ display: 'flex', alignItems: 'center', px: 2, pt: 2 }}>
                    <img
                      src={post.author?.profilePic ? `http://localhost:5000${post.author.profilePic}` : 'https://ui-avatars.com/api/?name=' + encodeURIComponent(post.author?.full_name || 'User') + '&background=90caf9&color=fff&rounded=true&size=48'}
                      alt="Profile"
                      style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', marginRight: 14, border: '2px solid #1976d2', boxShadow: '0 2px 8px rgba(25,118,210,0.10)' }}
                    />
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{post.author?.full_name || 'User'}</Typography>
                      <Typography variant="caption" color="text.secondary">{new Date(post.createdAt).toLocaleString()}</Typography>
                    </Box>
                  </Box>
                  {/* Description always above media */}
                  {post.content && (
                    <CardContent sx={{ pb: 1 }}>
                      <Typography variant="body1" sx={{ fontWeight: 600, mb: 1 }}>{post.content}</Typography>
                    </CardContent>
                  )}
                  {/* Media */}
                  {post.mediaUrl && (
                    <Box sx={{ position: 'relative', mt: 2 }}>
                      {/[.](jpg|jpeg|png|gif)$/i.test(post.mediaUrl) ? (
                        <img src={`http://localhost:5000${post.mediaUrl}`} alt="Media" style={{ width: '100%', maxHeight: 350, objectFit: 'cover', borderRadius: 8 }} />
                      ) : (
                        <Link href={`http://localhost:5000${post.mediaUrl}`} target="_blank" rel="noopener noreferrer">Download File</Link>
                      )}
                    </Box>
                  )}
                  {/* Project link */}
                  {post.projectLink && <Typography sx={{ px: 2, mb: 1 }}><Link href={post.projectLink} target="_blank">Project Link</Link></Typography>}
                  {/* Action bar */}
                  <CardActions sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2, pb: 1 }}>
                    <IconButton color={likedPosts.includes(post.id) ? 'error' : 'default'} onClick={() => handleLike(post.id)} disabled={likedPosts.includes(post.id)}>
                      <Badge badgeContent={likeCounts[post.id] || 0} color="error">
                        <FavoriteIcon />
                      </Badge>
                    </IconButton>
                    <IconButton onClick={() => handleOpenComments(post.id)}>
                      <Badge badgeContent={commentCounts[post.id] || 0} color="primary">
                        <CommentIcon />
                      </Badge>
                    </IconButton>
                    <IconButton onClick={() => handleShare(post.id)}>
                      <Badge badgeContent={shareCounts[post.id] || 0} color="secondary">
                      <ShareIcon />
                    </Badge>
                  </IconButton>
                </CardActions>
              </Card>
              ));
            })()}
          </>
        )}
        <AddPostModal open={addOpen} onClose={() => setAddOpen(false)} onPost={handleAddPost} />
        <CommentDialog
          open={commentDialogOpen}
          onClose={() => setCommentDialogOpen(false)}
          comments={activeComments}
          onAdd={handleAddComment}
          newComment={newComment}
          setNewComment={setNewComment}
          loading={commentLoading}
        />
      </>
    </Box>
  );
}
