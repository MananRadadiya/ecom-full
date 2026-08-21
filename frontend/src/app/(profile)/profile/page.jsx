'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Camera, Trash2, Upload, User, ShieldAlert, X, Eye, EyeOff } from 'lucide-react';
import ConfirmModal from '@/components/ui/ConfirmModal';
import ImageEditorModal from '@/components/ui/ImageEditorModal';
import OtpTimer from '@/components/ui/OtpTimer';

const AVATAR_STORAGE_KEY = 'profileAvatar';

export default function PersonalInformationPage() {
  const { user, updateProfile, changePassword, forgotPassword, resetPassword } = useAuth();
  const [loading, setLoading] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [editingFile, setEditingFile] = useState(null);
  const fileInputRef = useRef(null);

  // Verification states
  const { requestVerificationOTP, verifyOTP, refreshUser } = useAuth();
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [otp, setOtp] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: ''
  });

  const [showProfileOtpModal, setShowProfileOtpModal] = useState(false);
  const [profileOtp, setProfileOtp] = useState('');

  // Load avatar from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (saved) setAvatar(saved);
  }, []);

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ');
      setFormData({
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || '',
        email: user.email || '',
        phone: user.mobile || ''
      });
    }
  }, [user]);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password states
  const [showForgotPwdModal, setShowForgotPwdModal] = useState(false);
  const [forgotPwdOtp, setForgotPwdOtp] = useState('');
  const [forgotPwdNew, setForgotPwdNew] = useState('');
  const [forgotPwdConfirm, setForgotPwdConfirm] = useState('');
  const [forgotPwdLoading, setForgotPwdLoading] = useState(false);
  const [showForgotPwdNew, setShowForgotPwdNew] = useState(false);
  const [showForgotPwdConfirm, setShowForgotPwdConfirm] = useState(false);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (showVerifyModal || showForgotPwdModal || showProfileOtpModal) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      document.documentElement.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.documentElement.style.overflow = 'unset';
    };
  }, [showVerifyModal, showForgotPwdModal, showProfileOtpModal]);

  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    promotions: true
  });

  // ─── Avatar Handlers ───────────────────────────────────────────────────────
  const initiateUpload = (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (JPG, PNG, GIF, WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB');
      return;
    }

    setEditingFile(file);
  };

  const saveAvatar = (file) => {
    setEditingFile(null);
    setAvatarLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      setAvatar(dataUrl);
      localStorage.setItem(AVATAR_STORAGE_KEY, dataUrl);
      // Notify sidebar in the same tab (storage event only fires cross-tab natively)
      window.dispatchEvent(new StorageEvent('storage', { key: AVATAR_STORAGE_KEY, newValue: dataUrl }));
      setAvatarLoading(false);
      toast.success('Profile photo updated!');
    };
    reader.onerror = () => {
      setAvatarLoading(false);
      toast.error('Failed to read image file');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    initiateUpload(e.target.files?.[0]);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const handleRemoveAvatar = () => {
    setShowRemoveAvatarModal(true);
  };

  const confirmRemoveAvatar = () => {
    setShowRemoveAvatarModal(false);
    setAvatar(null);
    localStorage.removeItem(AVATAR_STORAGE_KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: AVATAR_STORAGE_KEY, newValue: null }));
    toast.success('Profile photo removed');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    initiateUpload(e.dataTransfer.files?.[0]);
  };

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showRemoveAvatarModal, setShowRemoveAvatarModal] = useState(false);
  const [showMobileVerificationModal, setShowMobileVerificationModal] = useState(false);
  const [showMobileOtpModal, setShowMobileOtpModal] = useState(false);
  const [mobileVerifyPassword, setMobileVerifyPassword] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');

  const handleProfileSave = (e) => {
    e.preventDefault();
    setShowConfirmModal(true);
  };

  const confirmProfileSave = async (otpValue = null, currentPassword = null, useOtpForMobile = false) => {
    setShowConfirmModal(false);
    setLoading(true);
    try {
      const name = `${formData.firstName} ${formData.lastName}`.trim();
      const payload = {
        name: name || undefined,
        email: formData.email?.trim() || undefined,
        mobile: formData.phone?.trim() || undefined
      };
      if (otpValue) payload.otp = otpValue;
      if (currentPassword) payload.currentPassword = currentPassword;
      if (useOtpForMobile) payload.useOtpForMobile = true;

      await updateProfile(payload);
      
      toast.success('Profile updated successfully');
      setShowProfileOtpModal(false);
      setShowMobileVerificationModal(false);
      setShowMobileOtpModal(false);
      setProfileOtp('');
      setMobileOtp('');
      setMobileVerifyPassword('');
    } catch (error) {
      console.log("Profile Save Error:", error.message);
      console.log("Error details:", JSON.stringify(error.errors, null, 2));
      
      if (error.errors?.[0]?.requiresVerification) {
        setShowMobileVerificationModal(true);
      } else if (error.errors?.[0]?.requiresMobileOtp) {
        setShowMobileOtpModal(true);
        setShowMobileVerificationModal(false);
        toast.success('OTP sent to your email');
      } else if (error.status === 428 || error.errors?.[0]?.requiresOtp) {
        setShowProfileOtpModal(true);
        toast.success('OTP sent to your new email');
      } else {
        const specificError = error.errors?.[0]?.message;
        toast.error(specificError || error.message || 'Failed to update profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendProfileOtp = async () => {
    setLoading(true);
    try {
      const name = `${formData.firstName} ${formData.lastName}`.trim();
      const payload = {
        name: name || undefined,
        email: formData.email?.trim() || undefined,
        mobile: formData.phone?.trim() || undefined
      };
      await updateProfile(payload);
    } catch (error) {
      if (error.status === 428 || error.errors?.[0]?.requiresOtp) {
        toast.success('OTP resent to your new email');
      } else {
        const specificError = error.errors?.[0]?.message;
        toast.error(specificError || error.message || 'Failed to resend OTP');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProfileOtpSubmit = (e) => {
    e.preventDefault();
    if (profileOtp.length !== 6) return toast.error('OTP must be 6 digits');
    confirmProfileSave(profileOtp);
  };

  const handleMobileOtpSubmit = (e) => {
    e.preventDefault();
    if (mobileOtp.length !== 6) return toast.error('OTP must be 6 digits');
    confirmProfileSave(mobileOtp);
  };

  const handleMobilePasswordSubmit = (e) => {
    e.preventDefault();
    if (!mobileVerifyPassword) return toast.error('Password is required');
    confirmProfileSave(null, mobileVerifyPassword);
  };

  const requestMobileOtp = (e) => {
    e.preventDefault();
    confirmProfileSave(null, null, true);
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      toast.success('Password changed successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleInitiateForgotPassword = async () => {
    try {
      setForgotPwdLoading(true);
      await forgotPassword(user.email);
      setShowForgotPwdModal(true);
      toast.success('Password reset OTP sent to your email');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to send OTP');
    } finally {
      setForgotPwdLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (forgotPwdNew !== forgotPwdConfirm) {
      return toast.error('Passwords do not match');
    }
    if (forgotPwdOtp.length !== 6) {
      return toast.error('OTP must be 6 digits');
    }
    
    try {
      setForgotPwdLoading(true);
      await resetPassword(user.email, forgotPwdOtp, forgotPwdNew);
      toast.success('Password reset successfully!');
      setShowForgotPwdModal(false);
      setForgotPwdOtp('');
      setForgotPwdNew('');
      setForgotPwdConfirm('');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to reset password');
    } finally {
      setForgotPwdLoading(false);
    }
  };

  const handleNotificationToggle = (key) => {
    const newVal = !notifications[key];
    setNotifications({ ...notifications, [key]: newVal });
    toast.success('Preferences updated');
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  const handleSendVerificationOTP = async () => {
    setVerifyLoading(true);
    try {
      await requestVerificationOTP();
      setOtpSent(true);
      setOtp('');
      setShowVerifyModal(true);
      toast.success('Verification code sent to your email');
    } catch (err) {
      toast.error(err.message || 'Failed to send OTP');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('OTP must be 6 digits');
    setVerifyLoading(true);
    try {
      await verifyOTP({ email: user.email, otp, purpose: 'verify_email' });
      await refreshUser();
      toast.success('Account verified successfully!');
      setShowVerifyModal(false);
    } catch (err) {
      toast.error(err.message || 'Verification failed');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div className="animate-fade-in flex flex-col gap-10">

      {user?.status === 'pending' && (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex gap-3">
            <ShieldAlert className="text-amber-500 shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-semibold text-amber-900">Account Verification Pending</h3>
              <p className="text-sm text-amber-700 mt-1">
                Your account is currently pending verification. Unverified accounts will be permanently deleted after 24 hours. Please verify your email to unlock all features.
              </p>
            </div>
          </div>
          <button 
            onClick={handleSendVerificationOTP}
            disabled={verifyLoading}
            className="btn bg-amber-500 hover:bg-amber-600 text-white shrink-0 whitespace-nowrap"
          >
            {verifyLoading ? 'Sending...' : 'Verify Now'}
          </button>
        </div>
      )}

      {/* ── Profile Photo Section ─────────────────────────────────────── */}
      <section>
        <h2 className="text-xl font-semibold mb-6">Profile Photo</h2>
        <div className="bg-paper border border-line rounded-md p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">

            {/* Avatar Preview */}
            <div className="relative flex-shrink-0 group">
              <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-line bg-surface-2 flex items-center justify-center shadow-sm">
                {avatarLoading ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="spinner w-7 h-7" />
                  </div>
                ) : avatar ? (
                  <img
                    src={avatar}
                    alt="Profile photo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-bold text-muted select-none">{initials}</span>
                )}
              </div>

              {/* Camera overlay button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-ink text-paper flex items-center justify-center shadow-md hover:bg-ink/80 transition-colors"
                title="Change photo"
              >
                <Camera size={14} />
              </button>
            </div>

            {/* Upload Controls */}
            <div className="flex-1 w-full">

              {/* Drag & Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  relative border-2 border-dashed rounded-md p-6 text-center cursor-pointer transition-all
                  ${isDragging
                    ? 'border-ink bg-surface-2 scale-[1.01]'
                    : 'border-line hover:border-ink hover:bg-surface-2'
                  }
                `}
              >
                <Upload
                  size={22}
                  className={`mx-auto mb-2 transition-colors ${isDragging ? 'text-ink' : 'text-muted'}`}
                />
                <p className="text-sm font-medium text-ink">
                  {isDragging ? 'Drop to upload' : 'Click or drag & drop to upload'}
                </p>
                <p className="text-xs text-muted mt-1">JPG, PNG, GIF or WebP · Max 5 MB</p>
              </div>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
                id="avatar-upload"
              />

              {/* Action Buttons */}
              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-primary flex items-center gap-2 text-sm py-2 px-4"
                >
                  <Upload size={15} />
                  Upload Photo
                </button>
                {avatar && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="flex items-center gap-2 text-sm font-medium text-rose-600 hover:text-rose-700 px-3 py-2 rounded-md hover:bg-rose-50 transition-colors border border-rose-200"
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Personal Info Section ─────────────────────────────────────── */}
      <section>
        <h2 className="text-xl font-semibold mb-6">Personal Information</h2>
        <form onSubmit={handleProfileSave} className="bg-paper p-6 rounded-md border border-line">
          <div className="grid sm:grid-cols-2 gap-5 mb-6">
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">First Name</label>
              <input
                type="text"
                className="field w-full"
                value={formData.firstName}
                onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">Last Name</label>
              <input
                type="text"
                className="field w-full"
                value={formData.lastName}
                onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">Email Address</label>
              <input
                type="email"
                className="field w-full"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$"
                title="Please enter a valid email address"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">Mobile Number</label>
              <input
                type="tel"
                className="field w-full"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                title="Please enter a valid 10-digit mobile number starting with 6-9"
                required
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary">
            Save Changes
          </button>
        </form>
      </section>

      {/* ── Change Password Section ───────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Change Password</h2>
          <button 
            type="button" 
            onClick={handleInitiateForgotPassword} 
            disabled={forgotPwdLoading}
            className="text-sm font-medium text-accent hover:text-accent-hover transition-colors"
          >
            {forgotPwdLoading ? 'Sending OTP...' : 'Forgot password?'}
          </button>
        </div>
        <form onSubmit={handlePasswordSave} className="bg-paper p-6 rounded-md border border-line">
          <div className="flex flex-col gap-5 mb-6 max-w-md">
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  className="field w-full pr-10"
                  value={passwordData.currentPassword}
                  onChange={e => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink focus:outline-none flex items-center justify-center"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">New Password</label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  className="field w-full pr-10"
                  value={passwordData.newPassword}
                  onChange={e => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink focus:outline-none flex items-center justify-center"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-2 mb-1.5">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="field w-full pr-10"
                  value={passwordData.confirmPassword}
                  onChange={e => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink focus:outline-none flex items-center justify-center"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary">
            Update Password
          </button>
        </form>
      </section>

      {/* ── Notification Preferences Section ─────────────────────────── */}
      <section>
        <h2 className="text-xl font-semibold mb-6">Notification Preferences</h2>
        <div className="bg-paper p-6 rounded-md border border-line flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-ink">Order Updates via Email</div>
              <div className="text-sm text-muted">Receive tracking info and order confirmation</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={notifications.email} onChange={() => handleNotificationToggle('email')} />
              <div className="w-11 h-6 bg-surface-2 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-ink"></div>
            </label>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-line">
            <div>
              <div className="font-semibold text-ink">Order Updates via SMS</div>
              <div className="text-sm text-muted">Get text alerts when out for delivery</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={notifications.sms} onChange={() => handleNotificationToggle('sms')} />
              <div className="w-11 h-6 bg-surface-2 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-ink"></div>
            </label>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-line">
            <div>
              <div className="font-semibold text-ink">Promotions & Offers</div>
              <div className="text-sm text-muted">Hear about sales and exclusive discounts</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={notifications.promotions} onChange={() => handleNotificationToggle('promotions')} />
              <div className="w-11 h-6 bg-surface-2 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-ink"></div>
            </label>
          </div>
        </div>
      </section>

      <ConfirmModal 
        isOpen={showConfirmModal}
        title="Confirm Changes"
        message="Are you sure you want to save these changes to your personal information?"
        onConfirm={() => confirmProfileSave()}
        onCancel={() => setShowConfirmModal(false)}
        confirmText="Save Changes"
        confirmStyle="btn-primary"
      />

      <ConfirmModal 
        isOpen={showRemoveAvatarModal}
        title="Remove Profile Photo"
        message="Are you sure you want to remove your profile photo?"
        onConfirm={confirmRemoveAvatar}
        onCancel={() => setShowRemoveAvatarModal(false)}
        confirmText="Remove"
        confirmStyle="btn-danger"
      />

      <ImageEditorModal
        open={!!editingFile}
        file={editingFile}
        onClose={() => setEditingFile(null)}
        onConfirm={saveAvatar}
        circular={true}
        aspectRatio="1:1"
      />

      {/* Verification Modal */}
      {mounted && showVerifyModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setShowVerifyModal(false)} />
          <div className="bg-paper rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-slide-up relative p-6 z-10">
            <button
              onClick={() => setShowVerifyModal(false)}
              className="absolute top-4 right-4 text-muted hover:text-ink transition-colors"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-accent-wash text-accent rounded-full flex items-center justify-center mb-4">
                <ShieldAlert size={24} />
              </div>
              <h3 className="text-lg font-semibold mb-2">Verify Your Account</h3>
              <p className="text-sm text-ink-2 mb-6">
                We sent a 6-digit code to <strong>{user?.email}</strong>.
              </p>
              <form onSubmit={handleVerifyOTP} className="w-full flex flex-col gap-4">
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="field text-center tracking-widest font-mono text-xl"
                  maxLength={6}
                  required
                  autoFocus
                />
                <OtpTimer onResend={handleSendVerificationOTP} loading={verifyLoading} />
                <button type="submit" disabled={verifyLoading || otp.length !== 6} className="btn btn-primary w-full mt-1">
                  {verifyLoading ? 'Verifying...' : 'Verify Now'}
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Forgot Password Modal */}
      {mounted && showForgotPwdModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setShowForgotPwdModal(false)} />
          <div className="bg-paper rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-slide-up relative p-6 z-10">
            <button
              onClick={() => setShowForgotPwdModal(false)}
              className="absolute top-4 right-4 text-muted hover:text-ink transition-colors"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col text-center">
              <h3 className="text-lg font-semibold mb-2">Reset Password</h3>
              <p className="text-sm text-ink-2 mb-6">
                Enter the OTP sent to <strong>{user?.email}</strong> and your new password.
              </p>
              <form onSubmit={handleResetPasswordSubmit} className="w-full flex flex-col gap-4 text-left">
                <div>
                  <label className="block text-sm font-medium text-ink-2 mb-1.5">Verification Code (OTP)</label>
                  <input
                    type="text"
                    value={forgotPwdOtp}
                    onChange={(e) => setForgotPwdOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="field text-center tracking-widest font-mono text-xl w-full"
                    maxLength={6}
                    required
                    autoFocus
                  />
                  <div className="mt-2 text-center">
                    <OtpTimer onResend={handleInitiateForgotPassword} loading={forgotPwdLoading} />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-ink-2 mb-1.5">New Password</label>
                  <div className="relative">
                    <input
                      type={showForgotPwdNew ? 'text' : 'password'}
                      value={forgotPwdNew}
                      onChange={(e) => setForgotPwdNew(e.target.value)}
                      className="field w-full pr-10"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink focus:outline-none flex items-center justify-center"
                      onClick={() => setShowForgotPwdNew(!showForgotPwdNew)}
                    >
                      {showForgotPwdNew ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-ink-2 mb-1.5">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showForgotPwdConfirm ? 'text' : 'password'}
                      value={forgotPwdConfirm}
                      onChange={(e) => setForgotPwdConfirm(e.target.value)}
                      className="field w-full pr-10"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink focus:outline-none flex items-center justify-center"
                      onClick={() => setShowForgotPwdConfirm(!showForgotPwdConfirm)}
                    >
                      {showForgotPwdConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={forgotPwdLoading || forgotPwdOtp.length !== 6 || !forgotPwdNew} className="btn btn-primary w-full mt-2">
                  {forgotPwdLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Email Change OTP Modal */}
      {mounted && showProfileOtpModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setShowProfileOtpModal(false)} />
          <div className="bg-paper rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-slide-up relative p-6 z-10">
            <button
              onClick={() => setShowProfileOtpModal(false)}
              className="absolute top-4 right-4 text-muted hover:text-ink transition-colors"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-accent-wash text-accent rounded-full flex items-center justify-center mb-4">
                <ShieldAlert size={24} />
              </div>
              <h3 className="text-lg font-semibold mb-2">Verify New Email</h3>
              <p className="text-sm text-ink-2 mb-6">
                We sent a 6-digit code to <strong>{formData.email}</strong>.
              </p>
              <form onSubmit={handleProfileOtpSubmit} className="w-full flex flex-col gap-4">
                <div>
                  <input
                    type="text"
                    value={profileOtp}
                    onChange={(e) => setProfileOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="field text-center tracking-widest font-mono text-xl w-full"
                    maxLength={6}
                    required
                    autoFocus
                  />
                  <div className="mt-3 text-center">
                    <OtpTimer onResend={handleResendProfileOtp} loading={loading} />
                  </div>
                </div>
                <button type="submit" disabled={loading || profileOtp.length !== 6} className="btn btn-primary w-full mt-1">
                  {loading ? 'Verifying...' : 'Verify & Save'}
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Verification Password Modal */}
      {mounted && showMobileVerificationModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setShowMobileVerificationModal(false)} />
          <div className="bg-paper rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-slide-up relative p-6 z-10">
            <button
              onClick={() => setShowMobileVerificationModal(false)}
              className="absolute top-4 right-4 text-muted hover:text-ink transition-colors"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-accent-wash text-accent rounded-full flex items-center justify-center mb-4">
                <ShieldAlert size={24} />
              </div>
              <h3 className="text-lg font-semibold mb-2">Verify Mobile Change</h3>
              <p className="text-sm text-ink-2 mb-6">
                Please enter your current password to authorize this change.
              </p>
              <form onSubmit={handleMobilePasswordSubmit} className="w-full flex flex-col gap-4">
                <div className="relative">
                  <input
                    type="password"
                    value={mobileVerifyPassword}
                    onChange={(e) => setMobileVerifyPassword(e.target.value)}
                    placeholder="Current Password"
                    className="field w-full text-center"
                    required
                    autoFocus
                  />
                </div>
                <button type="submit" disabled={loading || !mobileVerifyPassword} className="btn btn-primary w-full mt-1">
                  {loading ? 'Verifying...' : 'Verify & Save'}
                </button>
              </form>
              <div className="mt-4 w-full">
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-line"></div>
                  <span className="flex-shrink-0 mx-4 text-ink-3 text-xs uppercase tracking-wider">OR</span>
                  <div className="flex-grow border-t border-line"></div>
                </div>
                <button 
                  type="button" 
                  onClick={requestMobileOtp}
                  className="btn btn-secondary w-full text-sm mt-2"
                >
                  Verify via Email OTP instead
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Verification OTP Modal */}
      {mounted && showMobileOtpModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setShowMobileOtpModal(false)} />
          <div className="bg-paper rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-slide-up relative p-6 z-10">
            <button
              onClick={() => setShowMobileOtpModal(false)}
              className="absolute top-4 right-4 text-muted hover:text-ink transition-colors"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-accent-wash text-accent rounded-full flex items-center justify-center mb-4">
                <ShieldAlert size={24} />
              </div>
              <h3 className="text-lg font-semibold mb-2">Verify Mobile Change</h3>
              <p className="text-sm text-ink-2 mb-6">
                We sent a 6-digit code to your email.
              </p>
              <form onSubmit={handleMobileOtpSubmit} className="w-full flex flex-col gap-4">
                <div>
                  <input
                    type="text"
                    value={mobileOtp}
                    onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="field text-center tracking-widest font-mono text-xl w-full"
                    maxLength={6}
                    required
                    autoFocus
                  />
                  <div className="mt-3 text-center">
                    <OtpTimer onResend={requestMobileOtp} loading={loading} />
                  </div>
                </div>
                <button type="submit" disabled={loading || mobileOtp.length !== 6} className="btn btn-primary w-full mt-1">
                  {loading ? 'Verifying...' : 'Verify & Save'}
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
