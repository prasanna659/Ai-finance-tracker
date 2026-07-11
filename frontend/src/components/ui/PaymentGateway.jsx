import { useEffect, useState, useCallback } from 'react'
import { paymentApi } from '../../lib/api'
import toast from 'react-hot-toast'

/**
 * usePaymentGateway - Hook for Razorpay integration
 * 
 * This hook dynamically loads the Razorpay Checkout script and provides
 * a handlePayment function to initiate payments.
 * 
 * Usage:
 * const { handlePayment, isProcessing, scriptLoaded } = usePaymentGateway({
 *   onPaymentSuccess: (data) => console.log('Success', data),
 *   onPaymentFailed: (data) => console.log('Failed', data),
 * })
 * 
 * Then call: handlePayment(amount, purpose, options)
 * 
 * @param {Object} options - Configuration options
 * @param {Function} options.onPaymentSuccess - Callback when payment succeeds
 * @param {Function} options.onPaymentFailed - Callback when payment fails
 */
export function usePaymentGateway({ onPaymentSuccess, onPaymentFailed } = {}) {
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // Dynamically load Razorpay Checkout script
  useEffect(() => {
    if (window.Razorpay) {
      setScriptLoaded(true)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => setScriptLoaded(true)
    script.onerror = () => {
      console.error('Failed to load Razorpay script')
      toast.error('Payment gateway failed to load')
    }
    document.body.appendChild(script)

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script)
      }
    }
  }, [])

  /**
   * Initiates a payment flow using Razorpay
   * 
   * @param {number} amount - Amount in INR (e.g., 500 for ₹500)
   * @param {string} purpose - Payment purpose (e.g., "Credit Card Bill", "Premium Upgrade")
   * @param {Object} options - Additional Razorpay options (optional)
   */
  const handlePayment = useCallback(async (amount, purpose, options = {}) => {
    if (!scriptLoaded) {
      toast.error('Payment gateway is loading. Please wait...')
      return
    }

    if (isProcessing) {
      toast.error('Payment is already in progress')
      return
    }

    setIsProcessing(true)

    try {
      // Step 1: Create order from backend
      const orderResponse = await paymentApi.createOrder({ amount, purpose })
      const orderData = orderResponse.data

      // Step 2: Configure Razorpay options
      const razorpayOptions = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'WealthMind',
        description: purpose,
        order_id: orderData.orderId,
        handler: async (response) => {
          // Step 3: Verify payment on backend
          try {
            const verifyResponse = await paymentApi.verify({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            })

            if (verifyResponse.data.success) {
              toast.success('Payment successful!')
              onPaymentSuccess?.(verifyResponse.data)
            } else {
              toast.error('Payment verification failed')
              onPaymentFailed?.(verifyResponse.data)
            }
          } catch (error) {
            console.error('Payment verification error:', error)
            toast.error('Failed to verify payment')
            onPaymentFailed?.({ error: 'verification_failed' })
          } finally {
            setIsProcessing(false)
          }
        },
        prefill: {
          name: options.name || '',
          email: options.email || '',
          contact: options.contact || '',
        },
        notes: {
          purpose: purpose,
        },
        theme: {
          color: options.themeColor || '#4f8ef7',
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false)
            toast.error('Payment cancelled')
            onPaymentFailed?.({ error: 'cancelled' })
          },
        },
        ...options,
      }

      // Step 4: Open Razorpay Checkout
      if (window.Razorpay) {
        const rzp = new window.Razorpay(razorpayOptions)
        rzp.open()
      } else {
        // Demo mode fallback when Razorpay script is not loaded
        handleDemoPayment(orderData)
      }
    } catch (error) {
      console.error('Payment initiation error:', error)
      toast.error('Failed to initiate payment')
      setIsProcessing(false)
      onPaymentFailed?.({ error: 'initiation_failed' })
    }
  }, [scriptLoaded, isProcessing, onPaymentSuccess, onPaymentFailed])

  /**
   * Handles demo mode payment when Razorpay credentials are not configured
   */
  const handleDemoPayment = useCallback(async (orderData) => {
    toast('Demo mode — simulating payment...', { icon: '🔄' })
    
    setTimeout(async () => {
      try {
        const verifyResponse = await paymentApi.verify({
          orderId: orderData.orderId,
          paymentId: 'pay_demo_' + Math.random().toString(36).slice(2),
          signature: '',
        })

        if (verifyResponse.data.success) {
          toast.success('Demo payment successful!')
          onPaymentSuccess?.(verifyResponse.data)
        } else {
          toast.error('Demo payment failed')
          onPaymentFailed?.(verifyResponse.data)
        }
      } catch (error) {
        console.error('Demo payment error:', error)
        toast.error('Demo payment failed')
        onPaymentFailed?.({ error: 'demo_failed' })
      } finally {
        setIsProcessing(false)
      }
    }, 1500)
  }, [onPaymentSuccess, onPaymentFailed])

  return {
    handlePayment,
    isProcessing,
    scriptLoaded,
  }
}

export default usePaymentGateway
