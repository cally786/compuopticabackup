import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShoppingBagIcon, 
  Bars3Icon, 
  XMarkIcon,
  UserIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  HeartIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import { useCartStore } from '../../stores/cartStore';
import { useUserStore } from '../../stores/userStore';
import { AuthModal, type AuthModalMode } from '../auth';
import { APP_CONFIG } from '../../utils/constants';

interface HeaderProps {
  isMenuOpen?: boolean;
  onMenuToggle?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  isMenuOpen = false, 
  onMenuToggle 
}) => {
  const navigate = useNavigate();
  const { getTotalItems } = useCartStore();
  const { isAuthenticated, user, profile, signOut, getDisplayName, getInitials } = useUserStore();
  const totalItems = getTotalItems();
  
  // Auth modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthModalMode>('login');
  
  // User dropdown state
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };

    if (isUserDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserDropdownOpen]);

  const navigation = [
    { name: 'Inicio', href: '/' },
    { name: 'Catálogo', href: '/catalog' },
    { name: 'Marcas', href: '/brands' },
    { name: 'Contacto', href: '/contact' },
  ];

  // Auth functions
  const openAuthModal = (mode: AuthModalMode) => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    setIsUserDropdownOpen(false);
    navigate('/');
  };

  const userDropdownItems = [
    {
      name: 'Mi cuenta',
      href: '/account',
      icon: UserCircleIcon,
      onClick: () => {
        navigate('/account');
        setIsUserDropdownOpen(false);
      }
    },
    {
      name: 'Mis pedidos',
      href: '/account',
      icon: ClipboardDocumentListIcon,
      onClick: () => {
        navigate('/account');
        setIsUserDropdownOpen(false);
      }
    },
    {
      name: 'Favoritos',
      href: '/account',
      icon: HeartIcon,
      onClick: () => {
        navigate('/account');
        setIsUserDropdownOpen(false);
      }
    },
    {
      name: 'Configuración',
      href: '/account',
      icon: Cog6ToothIcon,
      onClick: () => {
        navigate('/account');
        setIsUserDropdownOpen(false);
      }
    }
  ];

  return (
    <header className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">CO</span>
              </div>
              <span className="text-xl font-bold text-gray-900">{APP_CONFIG.name}</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className="text-gray-700 hover:text-primary-600 px-3 py-2 text-sm font-medium transition-colors duration-200"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Catalog CTA */}
            <button 
              onClick={() => navigate('/catalog')}
              className="hidden sm:block bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 transform hover:scale-105"
            >
              👓 Ver Catálogo
            </button>

            {/* Authentication */}
            {isAuthenticated() ? (
              /* User Dropdown */
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className="flex items-center space-x-2 p-2 text-gray-700 hover:text-primary-600 hover:bg-gray-50 rounded-lg transition-colors duration-200"
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={getDisplayName()}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-700 font-medium text-sm">
                        {getInitials()}
                      </span>
                    </div>
                  )}
                  <span className="hidden sm:block text-sm font-medium">
                    {getDisplayName()}
                  </span>
                </button>

                {/* Dropdown Menu */}
                {isUserDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    {/* User Info */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">
                        {getDisplayName()}
                      </p>
                      <p className="text-sm text-gray-600">
                        {user?.email}
                      </p>
                    </div>

                    {/* Menu Items */}
                    <div className="py-1">
                      {userDropdownItems.map((item) => (
                        <button
                          key={item.name}
                          onClick={item.onClick}
                          className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary-600 transition-colors duration-200"
                        >
                          <item.icon className="h-4 w-4 mr-3" />
                          {item.name}
                        </button>
                      ))}
                    </div>

                    {/* Sign Out */}
                    <div className="border-t border-gray-100 pt-1">
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-200"
                      >
                        <ArrowRightOnRectangleIcon className="h-4 w-4 mr-3" />
                        Cerrar sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Auth Buttons */
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => openAuthModal('login')}
                  className="hidden sm:block text-sm font-medium text-gray-700 hover:text-primary-600 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                >
                  Iniciar sesión
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="hidden sm:block bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                >
                  Registrarse
                </button>
                {/* Mobile auth button */}
                <button
                  onClick={() => openAuthModal('login')}
                  className="sm:hidden p-2 text-gray-700 hover:text-primary-600 transition-colors duration-200"
                >
                  <UserIcon className="h-6 w-6" />
                </button>
              </div>
            )}

            {/* Cart */}
            <button
              onClick={() => navigate('/cart')}
              className="relative p-2 text-gray-700 hover:text-primary-600 transition-colors duration-200"
            >
              <ShoppingBagIcon className="h-6 w-6" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Mobile menu button */}
            <button
              onClick={onMenuToggle}
              className="md:hidden p-2 text-gray-700 hover:text-primary-600 transition-colors duration-200"
            >
              {isMenuOpen ? (
                <XMarkIcon className="h-6 w-6" />
              ) : (
                <Bars3Icon className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-gray-100 py-4">
            <div className="space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="block px-3 py-2 text-gray-700 hover:text-primary-600 hover:bg-gray-50 rounded-md text-base font-medium transition-colors duration-200"
                  onClick={onMenuToggle}
                >
                  {item.name}
                </Link>
              ))}
              
              {/* Mobile Auth Section */}
              {isAuthenticated() ? (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center space-x-3 px-3 py-2 mb-3">
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt={getDisplayName()}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-primary-700 font-medium">
                          {getInitials()}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {getDisplayName()}
                      </p>
                      <p className="text-xs text-gray-600">
                        {user?.email}
                      </p>
                    </div>
                  </div>
                  
                  {userDropdownItems.map((item) => (
                    <button
                      key={item.name}
                      onClick={() => {
                        item.onClick();
                        onMenuToggle?.();
                      }}
                      className="w-full flex items-center px-3 py-2 text-gray-700 hover:text-primary-600 hover:bg-gray-50 rounded-md text-base font-medium transition-colors duration-200"
                    >
                      <item.icon className="h-5 w-5 mr-3" />
                      {item.name}
                    </button>
                  ))}
                  
                  <button
                    onClick={() => {
                      handleSignOut();
                      onMenuToggle?.();
                    }}
                    className="w-full flex items-center px-3 py-2 text-red-600 hover:bg-red-50 rounded-md text-base font-medium transition-colors duration-200 mt-2"
                  >
                    <ArrowRightOnRectangleIcon className="h-5 w-5 mr-3" />
                    Cerrar sesión
                  </button>
                </div>
              ) : (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                  <button
                    onClick={() => {
                      openAuthModal('login');
                      onMenuToggle?.();
                    }}
                    className="w-full text-left px-3 py-2 text-gray-700 hover:text-primary-600 hover:bg-gray-50 rounded-md text-base font-medium transition-colors duration-200"
                  >
                    Iniciar sesión
                  </button>
                  <button
                    onClick={() => {
                      openAuthModal('register');
                      onMenuToggle?.();
                    }}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white px-4 py-3 rounded-lg text-base font-medium transition-colors duration-200"
                  >
                    Registrarse
                  </button>
                </div>
              )}
              
              <button 
                onClick={() => {
                  navigate('/catalog');
                  onMenuToggle?.();
                }}
                className="w-full mt-4 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-4 py-3 rounded-full text-sm font-semibold transition-all duration-300"
              >
                👓 Ver Catálogo Completo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        initialMode={authMode}
      />
    </header>
  );
};